/**
 * Remembers a trip the desk has already accepted, and how often one sender writes.
 * Held in this process, same as the desk's rate limit. A restart forgets it, which is safe:
 * the next mail is read again instead of being treated as a second booking.
 */

const DUPLICATE_REQUEST_WINDOW_MS = 24 * 60 * 60 * 1000;
const SENDER_FLOOD_WINDOW_MS = 60 * 60 * 1000;
export const SENDER_FLOOD_MAX_MAILS = 8;

interface OpenRequest {
  at: number;
  code: string;
}

const openRequests = new Map<string, OpenRequest>();
const senderHits = new Map<string, number[]>();

export function requestCodeFor(fingerprint: string): string {
  let hash = 0;
  for (const character of fingerprint) {
    hash = (hash * 33 + character.charCodeAt(0)) >>> 0;
  }
  return `CT-${1000 + (hash % 9000)}`;
}

export function findOpenRequest(fingerprint: string, now = Date.now()): string | null {
  const entry = openRequests.get(fingerprint);
  if (!entry) {
    return null;
  }
  if (now - entry.at > DUPLICATE_REQUEST_WINDOW_MS) {
    openRequests.delete(fingerprint);
    return null;
  }
  return entry.code;
}

export function rememberOpenRequest(fingerprint: string, now = Date.now()): string {
  const existing = findOpenRequest(fingerprint, now);
  if (existing) {
    return existing;
  }
  const code = requestCodeFor(fingerprint);
  openRequests.set(fingerprint, { at: now, code });
  return code;
}

/** Counts this mail. True when the sender is past the hourly cap, so the desk stays quiet. */
export function senderFlooded(sender: string, now = Date.now()): boolean {
  const recent = (senderHits.get(sender) ?? []).filter((at) => now - at <= SENDER_FLOOD_WINDOW_MS);
  recent.push(now);
  senderHits.set(sender, recent);
  return recent.length > SENDER_FLOOD_MAX_MAILS;
}
