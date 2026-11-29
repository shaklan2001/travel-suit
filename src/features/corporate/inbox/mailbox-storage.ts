import type { InboxItem } from "./useMailbox";

/**
 * The desk keeps what the fleet already decided in this browser, one entry per connected mailbox. A reload then
 * restores the inbox instead of reading every recent mail again, which would spend the same tokens twice.
 * Nothing here is a credential: Gmail tokens stay in the server's encrypted cookie.
 */

const KEY_PREFIX = "vibrium-desk:v1:";
const MAX_STORED_ITEMS = 150;
const TRIMMED_STORED_ITEMS = 40;

export interface StoredMailbox {
  items: InboxItem[];
  /** Thread id to the Gmail history id the desk last read. An unchanged thread is not fetched again. */
  threads: Record<string, string>;
}

function keyFor(mailbox: string): string {
  return `${KEY_PREFIX}${mailbox.toLowerCase()}`;
}

function isStoredItem(value: unknown): value is InboxItem {
  const item = value as Partial<InboxItem> | null;
  return typeof item === "object" && item !== null && typeof item.mail?.id === "string" && typeof item.mail?.threadKey === "string";
}

/** Returns null when nothing usable is stored. A damaged entry is dropped, not trusted. */
export function loadMailbox(mailbox: string): StoredMailbox | null {
  try {
    const raw = window.localStorage.getItem(keyFor(mailbox));
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { items?: unknown; threads?: unknown };
    if (!Array.isArray(parsed.items) || typeof parsed.threads !== "object" || parsed.threads === null) {
      window.localStorage.removeItem(keyFor(mailbox));
      return null;
    }
    return { items: parsed.items.filter(isStoredItem), threads: parsed.threads as Record<string, string> };
  } catch (error) {
    console.warn("Desk mailbox cache could not be read and was ignored.", error);
    return null;
  }
}

/** A thread still being read, or whose read failed, is not stored. After a reload the desk reads it again. */
function isSettled(item: InboxItem): boolean {
  return item.mail.outgoing === true || (item.decision !== null && item.decision.retryable !== true);
}

export function saveMailbox(mailbox: string, items: InboxItem[], threads: Record<string, string>): void {
  const unsettledThreads = new Set(items.filter((item) => !isSettled(item)).map((item) => item.mail.threadKey));
  const keptThreads = Object.fromEntries(Object.entries(threads).filter(([threadId]) => !unsettledThreads.has(threadId)));
  const keptItems = items.filter(isSettled);

  const attempt = (limit: number): boolean => {
    try {
      const payload: StoredMailbox = { items: keptItems.slice(0, limit), threads: keptThreads };
      window.localStorage.setItem(keyFor(mailbox), JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  };

  // Items arrive newest first, so a quota error keeps the most recent ones.
  if (!attempt(MAX_STORED_ITEMS) && !attempt(TRIMMED_STORED_ITEMS)) {
    console.warn("Desk mailbox cache is full and was not saved. A reload will read recent mail again.");
  }
}

export function clearMailbox(mailbox: string): void {
  try {
    window.localStorage.removeItem(keyFor(mailbox));
  } catch (error) {
    console.warn("Desk mailbox cache could not be cleared.", error);
  }
}
