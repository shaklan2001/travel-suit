import { NextResponse, type NextRequest } from "next/server";
import { overRateLimit } from "../../../../lib/fleet/rate-limit";
import { getGmailConfig } from "../../../../lib/gmail/config";
import { ensureAccessToken, GmailAuthError, GmailPermissionError, MailInputError } from "../../../../lib/gmail/google";
import { clearSession, isStrictSameOrigin, logGmailEvent, readSession, writeSession } from "../../../../lib/gmail/routes";
import { parseSendRequest, sendMail } from "../../../../lib/gmail/send";

export const dynamic = "force-dynamic";

const SEND_LIMIT = 20;
const SEND_WINDOW_MS = 60_000;

/**
 * Sends one mail from the connected Gmail account. A reply takes its recipient and thread from the original
 * Gmail message. A new mail takes one validated address. Only a person triggers this; the fleet never calls it.
 */
export async function POST(request: NextRequest) {
  const config = getGmailConfig(request);
  if (!config) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }
  if (!isStrictSameOrigin(request, config)) {
    logGmailEvent("send", "denied", { reason: "origin" });
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const session = readSession(request, config);
  if (!session) {
    return NextResponse.json({ error: "not_connected" }, { status: 401 });
  }
  if (overRateLimit(request, "gmail-send", SEND_LIMIT, SEND_WINDOW_MS)) {
    logGmailEvent("send", "denied", { reason: "rate_limited", mailbox: session.email });
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let payload;
  try {
    payload = parseSendRequest(await request.json());
  } catch (error) {
    const message = error instanceof MailInputError ? error.message : "Send a JSON body.";
    return NextResponse.json({ error: "bad_request", message }, { status: 400 });
  }

  try {
    const fresh = await ensureAccessToken(config, session);
    const sent = await sendMail(fresh.accessToken ?? "", payload);
    logGmailEvent("send", "ok", { mailbox: session.email, kind: payload.kind });

    const response = NextResponse.json({
      sent: { id: sent.id, threadId: sent.threadId, to: sent.to, subject: sent.subject, sentAt: new Date().toISOString() },
    });
    if (fresh !== session) {
      writeSession(response, fresh, config);
    }
    return response;
  } catch (error) {
    if (error instanceof MailInputError) {
      return NextResponse.json({ error: "bad_request", message: error.message }, { status: 400 });
    }
    if (error instanceof GmailPermissionError) {
      logGmailEvent("send", "denied", { reason: "send_scope_missing", mailbox: session.email });
      return NextResponse.json({ error: "send_not_permitted", message: error.message }, { status: 403 });
    }
    if (error instanceof GmailAuthError) {
      logGmailEvent("send", "denied", { reason: "gmail_refused_token", mailbox: session.email });
      const response = NextResponse.json({ error: "not_connected" }, { status: 401 });
      clearSession(response);
      return response;
    }
    logGmailEvent("send", "failed", { reason: "gmail_unavailable", message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "gmail_unavailable" }, { status: 502 });
  }
}
