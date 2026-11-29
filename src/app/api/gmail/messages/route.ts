import { NextResponse, type NextRequest } from "next/server";
import { getGmailConfig, INBOX_PAGE_SIZE } from "../../../../lib/gmail/config";
import { ensureAccessToken, fetchThread, GmailAuthError, listInboxThreads } from "../../../../lib/gmail/google";
import { clearSession, isSameOrigin, logGmailEvent, readSession, writeSession } from "../../../../lib/gmail/routes";

export const dynamic = "force-dynamic";

const THREAD_ID = /^[A-Za-z0-9_-]{1,64}$/;
const HISTORY_ID = /^\d{1,24}$/;
const MAX_KNOWN_THREADS = 500;

/**
 * The desk polls this. The browser says which threads it already holds, as thread id and history id. The answer
 * carries only the threads that are new or changed, each as the whole conversation. Triage runs in the browser.
 */
export async function POST(request: NextRequest) {
  const config = getGmailConfig(request);
  if (!config) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }
  if (!isSameOrigin(request, config)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const session = readSession(request, config);
  if (!session) {
    return NextResponse.json({ error: "not_connected" }, { status: 401 });
  }

  const known = await readKnownThreads(request);
  if (!known) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  try {
    const fresh = await ensureAccessToken(config, session);
    const accessToken = fresh.accessToken ?? "";
    const listed = await listInboxThreads(accessToken);
    const changed = listed.filter((thread) => known.get(thread.id) !== thread.historyId).slice(0, INBOX_PAGE_SIZE);
    const threads = await Promise.all(changed.map((thread) => fetchThread(accessToken, thread, fresh.email)));

    const response = NextResponse.json({ mailbox: fresh.email, threads });
    if (fresh !== session) {
      writeSession(response, fresh, config);
    }
    return response;
  } catch (error) {
    if (error instanceof GmailAuthError) {
      logGmailEvent("poll", "denied", { reason: "gmail_refused_token", mailbox: session.email });
      const response = NextResponse.json({ error: "not_connected" }, { status: 401 });
      clearSession(response);
      return response;
    }
    logGmailEvent("poll", "failed", { reason: "gmail_unavailable", message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "gmail_unavailable" }, { status: 502 });
  }
}

/** Thread id to history id, validated. Null when the body is malformed. */
async function readKnownThreads(request: NextRequest): Promise<Map<string, string> | null> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return null;
  }
  const threads = (body as { knownThreads?: unknown } | null)?.knownThreads;
  if (typeof threads !== "object" || threads === null || Array.isArray(threads)) {
    return null;
  }
  const entries = Object.entries(threads as Record<string, unknown>);
  if (entries.length > MAX_KNOWN_THREADS) {
    return null;
  }
  const known = new Map<string, string>();
  for (const [id, historyId] of entries) {
    if (!THREAD_ID.test(id) || typeof historyId !== "string" || !HISTORY_ID.test(historyId)) {
      return null;
    }
    known.set(id, historyId);
  }
  return known;
}
