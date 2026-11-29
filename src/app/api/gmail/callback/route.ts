import { timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { cookieOptions, getGmailConfig, STATE_COOKIE, VERIFIER_COOKIE } from "../../../../lib/gmail/config";
import { exchangeCode, GmailApiError, GmailAuthError } from "../../../../lib/gmail/google";
import { logGmailEvent, redirectToDesk, writeSession } from "../../../../lib/gmail/routes";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const config = getGmailConfig(request);
  if (!config) {
    logGmailEvent("callback", "failed", { reason: "not_configured" });
    return redirectToDesk(request.url, "not_configured");
  }

  const params = request.nextUrl.searchParams;
  const expectedState = request.cookies.get(STATE_COOKIE)?.value;
  const codeVerifier = request.cookies.get(VERIFIER_COOKIE)?.value;
  const returnedState = params.get("state");
  const code = params.get("code");

  if (params.get("error")) {
    logGmailEvent("callback", "denied", { reason: "user_or_google_denied" });
    return withOAuthCookiesCleared(redirectToDesk(config.appBaseUrl, "denied"));
  }
  if (!expectedState || !returnedState || !statesMatch(expectedState, returnedState)) {
    logGmailEvent("callback", "denied", { reason: "state_mismatch" });
    return withOAuthCookiesCleared(redirectToDesk(config.appBaseUrl, "state_mismatch"));
  }
  if (!code || !codeVerifier) {
    logGmailEvent("callback", "failed", { reason: "missing_code_or_verifier" });
    return withOAuthCookiesCleared(redirectToDesk(config.appBaseUrl, "error"));
  }

  try {
    const session = await exchangeCode(config, code, codeVerifier);
    const response = withOAuthCookiesCleared(redirectToDesk(config.appBaseUrl, "connected"));
    writeSession(response, session, config);
    logGmailEvent("callback", "ok", { mailbox: session.email });
    return response;
  } catch (error) {
    const reason = error instanceof GmailAuthError ? "google_rejected" : error instanceof GmailApiError ? "google_unavailable" : "unexpected";
    logGmailEvent("callback", "failed", { reason, message: error instanceof Error ? error.message : "unknown" });
    return withOAuthCookiesCleared(redirectToDesk(config.appBaseUrl, "error"));
  }
}

function statesMatch(expected: string, returned: string): boolean {
  const left = Buffer.from(expected);
  const right = Buffer.from(returned);
  return left.length === right.length && timingSafeEqual(left, right);
}

function withOAuthCookiesCleared(response: NextResponse): NextResponse {
  response.cookies.set(STATE_COOKIE, "", cookieOptions(0, "/api/gmail"));
  response.cookies.set(VERIFIER_COOKIE, "", cookieOptions(0, "/api/gmail"));
  return response;
}
