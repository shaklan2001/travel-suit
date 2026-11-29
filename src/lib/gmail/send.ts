import { GMAIL_API, GmailApiError, GmailAuthError, GmailPermissionError, gmailGet, MailInputError } from "./google";

export const MAX_SUBJECT_CHARACTERS = 300;
export const MAX_BODY_CHARACTERS = 20_000;
const MAX_ADDRESS_CHARACTERS = 254;
const MESSAGE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const EMAIL_PATTERN = /^[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']+$/;
const RFC_MESSAGE_ID_PATTERN = /^<[^<>\s]{1,512}>$/;
const BASE64_LINE_LENGTH = 76;

export type SendRequest =
  | { kind: "new"; to: string; subject: string; body: string }
  | { kind: "reply"; replyToMessageId: string; body: string };

export interface SentMail {
  id: string;
  threadId: string;
  to: string;
  subject: string;
}

/** Validates the untrusted request body. Throws MailInputError naming the field that failed. */
export function parseSendRequest(raw: unknown): SendRequest {
  if (typeof raw !== "object" || raw === null) {
    throw new MailInputError("Send a JSON object.");
  }
  const input = raw as Record<string, unknown>;
  const body = requireText(input.body, "body", MAX_BODY_CHARACTERS);

  if (input.kind === "reply") {
    const replyToMessageId = typeof input.replyToMessageId === "string" ? input.replyToMessageId : "";
    if (!MESSAGE_ID_PATTERN.test(replyToMessageId)) {
      throw new MailInputError("replyToMessageId is not a valid Gmail message id.");
    }
    return { kind: "reply", replyToMessageId, body };
  }
  if (input.kind === "new") {
    return {
      kind: "new",
      to: requireAddress(input.to, "to"),
      subject: requireText(input.subject, "subject", MAX_SUBJECT_CHARACTERS),
      body,
    };
  }
  throw new MailInputError('kind must be "new" or "reply".');
}

function requireText(value: unknown, field: string, max: number): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new MailInputError(`${field} is required.`);
  }
  if (value.length > max) {
    throw new MailInputError(`${field} must be at most ${max} characters.`);
  }
  return value;
}

function requireAddress(value: unknown, field: string): string {
  const address = typeof value === "string" ? value.trim() : "";
  if (address.length === 0 || address.length > MAX_ADDRESS_CHARACTERS || !EMAIL_PATTERN.test(address)) {
    throw new MailInputError(`${field} must be a single valid email address.`);
  }
  return address;
}

interface ReplyContext {
  to: string;
  subject: string;
  threadId: string;
  inReplyTo: string | null;
  references: string | null;
}

interface MetadataMessage {
  threadId: string;
  payload?: { headers?: { name: string; value: string }[] };
}

/** The recipient, subject and thread of a reply come from the original message, never from the browser. */
async function replyContextFor(accessToken: string, messageId: string): Promise<ReplyContext> {
  const params = new URLSearchParams({ format: "metadata" });
  for (const name of ["From", "Reply-To", "Subject", "Message-ID", "References"]) {
    params.append("metadataHeaders", name);
  }
  const original = await gmailGet<MetadataMessage>(accessToken, `/messages/${encodeURIComponent(messageId)}?${params.toString()}`);
  const header = (name: string) =>
    original.payload?.headers?.find((item) => item.name.toLowerCase() === name)?.value?.trim() ?? "";

  const to = addressOf(header("reply-to") || header("from"));
  if (!to) {
    throw new MailInputError("The original mail has no address to reply to.");
  }
  const messageIdHeader = header("message-id");
  const inReplyTo = RFC_MESSAGE_ID_PATTERN.test(messageIdHeader) ? messageIdHeader : null;
  const priorReferences = header("references");
  return {
    to,
    subject: replySubject(header("subject")),
    threadId: original.threadId,
    inReplyTo,
    references: inReplyTo ? [priorReferences, inReplyTo].filter(Boolean).join(" ") : null,
  };
}

/** Pulls the bare address from `Name <addr>` or `addr`. Returns null when it is not a single valid address. */
export function addressOf(headerValue: string): string | null {
  const match = headerValue.match(/<([^<>]+)>\s*$/);
  const candidate = (match ? match[1] : headerValue).trim();
  return EMAIL_PATTERN.test(candidate) && candidate.length <= MAX_ADDRESS_CHARACTERS ? candidate : null;
}

function replySubject(original: string): string {
  const subject = original.replace(/[\r\n]+/g, " ").trim() || "(no subject)";
  return /^re:/i.test(subject) ? subject : `Re: ${subject}`;
}

/** Header values must stay on one line. A CR or LF here would let a caller inject extra headers. */
function headerValue(value: string): string {
  if (/[\r\n]/.test(value)) {
    throw new MailInputError("Header values cannot contain line breaks.");
  }
  return value;
}

function encodedSubject(subject: string): string {
  return `=?UTF-8?B?${Buffer.from(headerValue(subject), "utf8").toString("base64")}?=`;
}

function wrapBase64(text: string): string {
  const encoded = Buffer.from(text.replace(/\r?\n/g, "\r\n"), "utf8").toString("base64");
  return encoded.match(new RegExp(`.{1,${BASE64_LINE_LENGTH}}`, "g"))?.join("\r\n") ?? "";
}

function buildRawMessage(parts: { to: string; subject: string; body: string; inReplyTo: string | null; references: string | null }): string {
  const headers = [
    `To: ${headerValue(parts.to)}`,
    `Subject: ${encodedSubject(parts.subject)}`,
    ...(parts.inReplyTo ? [`In-Reply-To: ${headerValue(parts.inReplyTo)}`] : []),
    ...(parts.references ? [`References: ${headerValue(parts.references)}`] : []),
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
  ];
  return Buffer.from(`${headers.join("\r\n")}\r\n\r\n${wrapBase64(parts.body)}`, "utf8").toString("base64url");
}

/** Sends one message from the connected mailbox. From is set by Gmail to the authenticated account. */
export async function sendMail(accessToken: string, request: SendRequest): Promise<SentMail> {
  const context =
    request.kind === "reply"
      ? await replyContextFor(accessToken, request.replyToMessageId)
      : { to: request.to, subject: request.subject, threadId: null, inReplyTo: null, references: null };

  const raw = buildRawMessage({
    to: context.to,
    subject: context.subject,
    body: request.body,
    inReplyTo: context.inReplyTo,
    references: context.references,
  });

  const response = await fetch(`${GMAIL_API}/messages/send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(context.threadId ? { raw, threadId: context.threadId } : { raw }),
    cache: "no-store",
  });
  if (response.status === 401) {
    throw new GmailAuthError("Gmail refused the send request.");
  }
  if (response.status === 403) {
    throw new GmailPermissionError("Gmail did not allow sending. Reconnect Google and allow send access.");
  }
  if (!response.ok) {
    throw new GmailApiError(`Gmail send returned ${response.status}.`);
  }
  const sent = (await response.json()) as { id: string; threadId: string };
  return { id: sent.id, threadId: sent.threadId, to: context.to, subject: context.subject };
}
