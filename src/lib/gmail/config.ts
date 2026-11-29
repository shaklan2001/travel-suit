/**
 * Gmail connection for the corporate desk. The fleet reads the inbox, and a person sends replies and new mail.
 * Imported only from route handlers under src/app/api/gmail. Secrets never reach the browser.
 */

export const GMAIL_READ_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
/** Send only. It cannot read, delete or manage mail, which is why it is used instead of gmail.compose or full access. */
export const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
export const GMAIL_SCOPES = [GMAIL_READ_SCOPE, GMAIL_SEND_SCOPE] as const;

export const SESSION_COOKIE = "gmail_session";
export const STATE_COOKIE = "gmail_oauth_state";
/** Holds the PKCE code_verifier between the redirect to Google and the callback. */
export const VERIFIER_COOKIE = "gmail_oauth_verifier";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
export const STATE_MAX_AGE_SECONDS = 60 * 10;

/** Only recent inbox mail is triaged. Older threads stay with the desk as they are. */
export const INBOX_QUERY = "in:inbox newer_than:7d";
export const INBOX_PAGE_SIZE = 25;

const MIN_SECRET_LENGTH = 32;

export interface GmailConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  appBaseUrl: string;
  sessionSecret: string;
}

/**
 * APP_BASE_URL is one origin, or several separated by commas (local and deployed). Returns the valid ones,
 * without trailing slashes. Null when any entry is not a URL, so a typo is reported instead of half working.
 */
function parseBaseUrls(raw: string | undefined): string[] | null {
  const entries = (raw ?? "")
    .split(",")
    .map((entry) => entry.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  if (entries.length === 0) {
    return null;
  }
  for (const entry of entries) {
    try {
      new URL(entry);
    } catch {
      console.error(JSON.stringify({ scope: "gmail", event: "config", outcome: "failed", reason: "APP_BASE_URL has an entry that is not a URL" }));
      return null;
    }
  }
  return entries;
}

/**
 * Null until every variable in .env.example is set. The UI then says Gmail is not configured.
 * The base URL is the allowed entry whose origin matches the request, so one build serves localhost and the deployed
 * site, each with its own redirect URI. A request from any other origin falls back to the first entry.
 */
export function getGmailConfig(request: { url: string }): GmailConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const baseUrls = parseBaseUrls(process.env.APP_BASE_URL);
  const sessionSecret = process.env.GMAIL_SESSION_SECRET?.trim();

  if (!clientId || !clientSecret || !baseUrls || !sessionSecret || sessionSecret.length < MIN_SECRET_LENGTH) {
    return null;
  }

  const requestOrigin = new URL(request.url).origin;
  const appBaseUrl = baseUrls.find((entry) => new URL(entry).origin === requestOrigin) ?? baseUrls[0];

  return {
    clientId,
    clientSecret,
    appBaseUrl,
    sessionSecret,
    redirectUri: `${appBaseUrl}/api/gmail/callback`,
  };
}

export function cookieOptions(maxAge: number, path = "/") {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path,
    maxAge,
  };
}
