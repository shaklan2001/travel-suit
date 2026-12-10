import { createHash, randomBytes } from "node:crypto";
import { isAutomatedHeader, isAutomatedNotice } from "../../data/mail-guards";
import type { InboxMail } from "../../data/inbox-triage";
import { MAX_PASTED_EMAIL_CHARACTERS } from "../../data/corporate-desk";
import { GMAIL_SCOPES, INBOX_PAGE_SIZE, INBOX_QUERY, type GmailConfig } from "./config";
import type { GmailSession } from "./session";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
export const GMAIL_API = "https://gmail.googleapis.com/gmail/v1/users/me";

/** Refresh a little early so a poll never runs on a token that expires mid-request. */
const ACCESS_TOKEN_SKEW_MS = 60_000;

export class GmailAuthError extends Error {}
export class GmailApiError extends Error {}
/** Google accepted the token but the mailbox refused the action, for example a missing send scope. */
export class GmailPermissionError extends Error {}
export class MailInputError extends Error {}

const VERIFIER_BYTES = 48;

export interface PkcePair {
  verifier: string;
  challenge: string;
}

/** RFC 7636: a random verifier (64 chars) and its S256 challenge. Only the challenge goes to Google. */
export function createPkcePair(): PkcePair {
  const verifier = randomBytes(VERIFIER_BYTES).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function consentUrl(config: GmailConfig, state: string, codeChallenge: string): string {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: GMAIL_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

interface TokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
}

async function postToken(body: URLSearchParams): Promise<TokenResponse> {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (response.status === 400 || response.status === 401) {
    throw new GmailAuthError("Google rejected the token request.");
  }
  if (!response.ok) {
    throw new GmailApiError(`Token endpoint returned ${response.status}.`);
  }
  return (await response.json()) as TokenResponse;
}

export async function exchangeCode(config: GmailConfig, code: string, codeVerifier: string): Promise<GmailSession> {
  const tokens = await postToken(
    new URLSearchParams({
      code,
      code_verifier: codeVerifier,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
    }),
  );
  if (!tokens.refresh_token) {
    throw new GmailAuthError("Google did not return a refresh token.");
  }
  const granted = tokens.scope?.split(" ") ?? [];
  if (!GMAIL_SCOPES.every((scope) => granted.includes(scope))) {
    throw new GmailAuthError("Gmail read and send access were not both granted.");
  }
  const email = await fetchMailboxAddress(tokens.access_token);
  return {
    refreshToken: tokens.refresh_token,
    email,
    accessToken: tokens.access_token,
    accessTokenExpiresAt: Date.now() + tokens.expires_in * 1000,
  };
}

/** Returns the same session when the access token is still good, or a refreshed copy. */
export async function ensureAccessToken(config: GmailConfig, session: GmailSession): Promise<GmailSession> {
  if (session.accessToken && session.accessTokenExpiresAt && session.accessTokenExpiresAt - ACCESS_TOKEN_SKEW_MS > Date.now()) {
    return session;
  }
  const tokens = await postToken(
    new URLSearchParams({
      refresh_token: session.refreshToken,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "refresh_token",
    }),
  );
  return {
    ...session,
    accessToken: tokens.access_token,
    accessTokenExpiresAt: Date.now() + tokens.expires_in * 1000,
  };
}

export async function revokeToken(token: string): Promise<void> {
  await fetch(REVOKE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token }),
    cache: "no-store",
  }).catch(() => undefined);
}

export async function gmailGet<T>(accessToken: string, path: string): Promise<T> {
  const response = await fetch(`${GMAIL_API}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (response.status === 401 || response.status === 403) {
    throw new GmailAuthError("Gmail refused the request.");
  }
  if (!response.ok) {
    throw new GmailApiError(`Gmail returned ${response.status}.`);
  }
  return (await response.json()) as T;
}

async function fetchMailboxAddress(accessToken: string): Promise<string> {
  const profile = await gmailGet<{ emailAddress: string }>(accessToken, "/profile");
  return profile.emailAddress;
}

export interface InboxThreadSummary {
  id: string;
  /** Changes whenever the thread gets a new message or label, so an unchanged thread is never fetched again. */
  historyId: string;
}

export interface InboxThread extends InboxThreadSummary {
  /** Every message in the conversation, oldest first, including the replies sent from this mailbox. */
  messages: InboxMail[];
}

export async function listInboxThreads(accessToken: string): Promise<InboxThreadSummary[]> {
  const params = new URLSearchParams({ q: INBOX_QUERY, maxResults: String(INBOX_PAGE_SIZE) });
  const page = await gmailGet<{ threads?: InboxThreadSummary[] }>(accessToken, `/threads?${params.toString()}`);
  return (page.threads ?? []).map((thread) => ({ id: thread.id, historyId: thread.historyId }));
}

interface GmailPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPart[];
  headers?: { name: string; value: string }[];
}

interface GmailMessage {
  id: string;
  threadId: string;
  internalDate?: string;
  labelIds?: string[];
  payload?: GmailPart;
}

/** The whole conversation in one call: every message, with the labels that tell sent mail from received mail. */
export async function fetchThread(accessToken: string, summary: InboxThreadSummary, mailbox: string): Promise<InboxThread> {
  const thread = await gmailGet<{ messages?: GmailMessage[] }>(accessToken, `/threads/${encodeURIComponent(summary.id)}?format=full`);
  const messages = (thread.messages ?? []).map((message) => toInboxMail(message, mailbox));
  messages.sort((left, right) => left.receivedAt.localeCompare(right.receivedAt));
  return { id: summary.id, historyId: summary.historyId, messages };
}

function toInboxMail(message: GmailMessage, mailbox: string): InboxMail {
  const header = (name: string) =>
    message.payload?.headers?.find((item) => item.name.toLowerCase() === name)?.value?.trim() ?? "";
  const labels = message.labelIds ?? [];
  const from = header("from");
  const subject = header("subject") || "(no subject)";
  const body = readableBody(message.payload).slice(0, MAX_PASTED_EMAIL_CHARACTERS);
  // A copy of the desk's own mail can land in the inbox. It must not be read as a new request.
  const sentByThisMailbox = addressOf(from) !== "" && addressOf(from) === mailbox.toLowerCase();

  return {
    id: message.id,
    threadKey: message.threadId,
    from,
    to: header("to"),
    cc: header("cc"),
    subject,
    receivedAt: new Date(Number(message.internalDate ?? Date.now())).toISOString(),
    body,
    sourceUrl: `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(mailbox)}#inbox/${encodeURIComponent(message.threadId)}`,
    outgoing: sentByThisMailbox || (labels.includes("SENT") && !labels.includes("INBOX")),
    automated: isAutomatedHeader(header) || isAutomatedNotice(subject, body),
  };
}

function addressOf(value: string): string {
  const boxed = value.match(/<([^>]+)>/)?.[1] ?? value;
  return boxed.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]?.toLowerCase() ?? "";
}

function readableBody(payload: GmailPart | undefined): string {
  if (!payload) {
    return "";
  }
  const plain = findPart(payload, "text/plain");
  if (plain?.body?.data) {
    return decode(plain.body.data).trim();
  }
  const html = findPart(payload, "text/html");
  return html?.body?.data ? htmlToText(decode(html.body.data)) : "";
}

function findPart(part: GmailPart, mimeType: string): GmailPart | undefined {
  if (part.mimeType === mimeType && part.body?.data) {
    return part;
  }
  for (const child of part.parts ?? []) {
    const found = findPart(child, mimeType);
    if (found) {
      return found;
    }
  }
  return undefined;
}

function decode(data: string): string {
  return Buffer.from(data, "base64url").toString("utf8");
}

function htmlToText(html: string): string {
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
