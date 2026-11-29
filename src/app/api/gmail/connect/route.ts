import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, getGmailConfig, STATE_COOKIE, STATE_MAX_AGE_SECONDS, VERIFIER_COOKIE } from "../../../../lib/gmail/config";
import { consentUrl, createPkcePair } from "../../../../lib/gmail/google";
import { logGmailEvent, redirectToDesk } from "../../../../lib/gmail/routes";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const config = getGmailConfig(request);
  if (!config) {
    logGmailEvent("connect", "failed", { reason: "not_configured" });
    return redirectToDesk(request.url, "not_configured");
  }

  const state = randomBytes(32).toString("hex");
  const pkce = createPkcePair();
  const response = NextResponse.redirect(consentUrl(config, state, pkce.challenge));
  response.cookies.set(STATE_COOKIE, state, cookieOptions(STATE_MAX_AGE_SECONDS, "/api/gmail"));
  response.cookies.set(VERIFIER_COOKIE, pkce.verifier, cookieOptions(STATE_MAX_AGE_SECONDS, "/api/gmail"));
  logGmailEvent("connect", "ok", { step: "redirect_to_google" });
  return response;
}
