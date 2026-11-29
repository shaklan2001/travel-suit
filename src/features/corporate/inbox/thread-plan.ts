import type { InboxMail } from "../../../data/inbox-triage";

/** One Gmail conversation as the server returns it: every message, oldest first. */
export interface GmailThread {
  id: string;
  historyId: string;
  messages: InboxMail[];
}

/** Why the fleet does not read a mail: you already replied to it, or a newer mail in the thread replaces it. */
export type SettledReason = "answered" | "superseded";

export interface ThreadPlan {
  /** Unseen mail sent from this mailbox. Shown in the thread, never read. */
  outgoing: InboxMail[];
  /** Unseen received mail the fleet must not read. */
  settled: { mail: InboxMail; reason: SettledReason }[];
  /** Unseen received mail for the fleet. At most one per thread: the newest mail you have not answered. */
  toRead: InboxMail[];
  /** How a mail the desk already holds changes now. Null leaves it as it is. */
  closeExisting: (mail: InboxMail) => SettledReason | null;
}

/**
 * Decides what to do with a conversation, so a reload or a long chain never costs a second read.
 * The newest received mail quotes the ones before it, so reading it covers the thread. A mail with a reply of
 * yours after it is answered, and the fleet leaves it alone.
 */
export function planThread(thread: GmailThread, knownIds: ReadonlySet<string>): ThreadPlan {
  const received = thread.messages.filter((mail) => !mail.outgoing);
  const newestReceivedId = received[received.length - 1]?.id ?? null;
  const isAnswered = (mail: InboxMail) =>
    thread.messages.some((other) => other.outgoing === true && other.receivedAt > mail.receivedAt);

  const closeExisting = (mail: InboxMail): SettledReason | null => {
    if (mail.outgoing) {
      return null;
    }
    if (isAnswered(mail)) {
      return "answered";
    }
    return mail.id !== newestReceivedId ? "superseded" : null;
  };

  const plan: ThreadPlan = { outgoing: [], settled: [], toRead: [], closeExisting };
  for (const mail of thread.messages) {
    if (knownIds.has(mail.id)) {
      continue;
    }
    if (mail.outgoing) {
      plan.outgoing.push(mail);
      continue;
    }
    const reason = closeExisting(mail);
    if (reason) {
      plan.settled.push({ mail, reason });
    } else {
      plan.toRead.push(mail);
    }
  }
  return plan;
}
