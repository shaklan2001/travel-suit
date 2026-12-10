"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEMO_ARRIVAL_GAP_MS, demoMailboxMails, parseRawEmail } from "../../../data/demo-mailbox";
import { MAX_PASTED_EMAIL_CHARACTERS } from "../../../data/corporate-desk";
import {
  automatedMailDecision,
  caseCodeFor,
  senderName,
  composeConversation,
  looksLikeTravelMail,
  requestText,
  triageMail,
  type InboxMail,
  type MailDecision,
  type MailOutcome,
} from "../../../data/inbox-triage";
import { formatReceivedStamp } from "../../../data/mail-guards";
import { decisionFromFleet, fleetFailureDecision, settledDecision } from "../../../data/live-triage";
import type { FleetRun } from "../../../lib/fleet/types";
import { clearMailbox, loadMailbox, saveMailbox } from "./mailbox-storage";
import { planThread, type GmailThread, type SettledReason } from "./thread-plan";

/** What the OAuth callback appends to the queue URL. Mirrors ConnectOutcome in lib/gmail/routes. */
const GMAIL_OUTCOME_PARAM = "gmail";
const GMAIL_OUTCOME_NOTICES: Record<string, string> = {
  denied: "Google sign-in was cancelled. No mailbox was connected.",
  not_configured: "Gmail is not configured on this server yet, so the demo mailbox is used.",
  state_mismatch: "The sign-in could not be verified. Please try connecting again.",
  error: "Google sign-in did not complete. Please try connecting again.",
};

interface GmailStatus {
  configured: boolean;
  connected: boolean;
  email: string | null;
}

async function fetchGmailStatus(): Promise<GmailStatus | null> {
  try {
    const response = await fetch("/api/gmail/status", { cache: "no-store" });
    return response.ok ? ((await response.json()) as GmailStatus) : null;
  } catch {
    return null;
  }
}

/** What the send route accepts. A reply names the Gmail message it answers; the server finds the recipient. */
export type OutgoingMail =
  | { kind: "new"; to: string; subject: string; body: string }
  | { kind: "reply"; replyToMessageId: string; body: string };

export type SendResult =
  | { ok: true; sent: SentReply; message: { id: string; threadId: string; to: string } }
  | { ok: false; message: string };

const SEND_ERROR_MESSAGES: Record<number, string> = {
  401: "Your Google session ended. Connect Gmail again to send.",
  429: "You are sending too fast. Wait a minute and try again.",
  502: "Gmail did not accept the mail. Nothing was sent. Try again.",
};

/** Sends through the server. Nothing is reported as sent unless Gmail accepted it. */
async function postOutgoingMail(mail: OutgoingMail): Promise<SendResult> {
  try {
    const response = await fetch("/api/gmail/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mail),
    });
    if (response.ok) {
      const { sent } = (await response.json()) as { sent: { id: string; threadId: string; to: string; subject: string; sentAt: string } };
      return {
        ok: true,
        sent: { by: "you", subject: sent.subject, body: mail.body, sentAt: sent.sentAt },
        message: { id: sent.id, threadId: sent.threadId, to: sent.to },
      };
    }
    const detail = (await response.json().catch(() => null)) as { message?: string } | null;
    return { ok: false, message: detail?.message ?? SEND_ERROR_MESSAGES[response.status] ?? "The mail could not be sent." };
  } catch {
    return { ok: false, message: "Could not reach the desk server. Nothing was sent." };
  }
}

export const DEMO_MAILBOX_ADDRESS = "corporatetravel@company.com";

export type MailboxSource = "none" | "gmail" | "demo";

/** Which mail system the desk mailbox lives on. */
export type MailProvider = "outlook" | "gmail" | "forward";

export const PROVIDER_LABELS: Record<MailProvider, { name: string; via: string }> = {
  outlook: { name: "Outlook", via: "Microsoft 365" },
  gmail: { name: "Gmail", via: "Google Workspace" },
  forward: { name: "Mail", via: "mail forwarding" },
};

export interface InboxItem {
  mail: InboxMail;
  /** Null while the fleet is still reading the mail. */
  decision: MailDecision | null;
  read: boolean;
  starred: boolean;
  /** The reporting manager's answer on a confirmed trip. Null until they answer. */
  approval: ManagerVerdict | null;
  /** Set when the desk sent the fleet's reply by itself. */
  sent: SentReply | null;
  /** Set when a person closes the exception: what they did. The case then counts as Handled. */
  resolution: string | null;
}

export type ManagerVerdict = "approved" | "rejected";

export interface SentReply {
  /** Anika sent it by herself in the demo; a person sent it from the desk. */
  by: "anika" | "you";
  subject: string | null;
  body: string;
  sentAt: string;
}

export interface MailboxToast {
  id: number;
  text: string;
}

/** While the page is open the desk checks Gmail on this cadence. */
export const POLL_INTERVAL_MS = 30_000;
/** Short visible "reading" beat so a person can see a new mail being picked up. */
const READING_BEAT_MS = 900;
const TOAST_MS = 4_000;
const MAX_KNOWN_THREADS_SENT = 500;
/** Wait for edits to settle before writing the cache, so a burst of updates is one write. */
const SAVE_DELAY_MS = 400;
const SETTLED: Record<SettledReason, { summary: string; resolution: string }> = {
  answered: { summary: "You already replied to this mail in Gmail. The fleet did not read it again.", resolution: "Replied in Gmail" },
  superseded: {
    summary: "A newer mail in this thread was read instead. Nothing more to do on this one.",
    resolution: "Superseded by a newer mail in the thread",
  },
};
/**
 * Tells the classifier what this mailbox is for. Flight asks always run — family wording does not block a search.
 * Hotel/package itineraries without a flight ask stay out of scope (phase 2).
 */
const DESK_BRIEF =
  "Desk: corporate travel desk for air travel. Action any mail that asks for flights, tickets, a city trip, " +
  "holiday travel to a destination, a booking resume, a change, a confirmation or a cancellation — including " +
  "family or weekend wording. Extract origin, destination and date; if one is missing, clarify (do not invent). " +
  "Do not suppress just because the trip sounds personal. Suppress only spam, pure FYI with no booking ask, or " +
  "explicit hotel-only / multi-day package itinerary asks with no flight or destination booking " +
  "(suppressReason not_travel: itinerary_phase2). Internal FYIs stay fyi_internal.";
/** Each travel mail is up to nine worker runs, so only a few go to the fleet at once. */
const MAX_PARALLEL_FLEET_RUNS = 3;

export function useMailbox() {
  const [source, setSource] = useState<MailboxSource>("none");
  const [mailboxAddress, setMailboxAddress] = useState<string | null>(null);
  const [provider, setProvider] = useState<MailProvider>("outlook");
  const [items, setItems] = useState<InboxItem[]>([]);
  const [checking, setChecking] = useState(false);
  const [toast, setToast] = useState<MailboxToast | null>(null);
  /** Why the last Google sign-in did not connect. Shown on the connect screen. */
  const [connectNotice, setConnectNotice] = useState<string | null>(null);

  /** The ?gmail= result Google's callback sent back. Undefined until read once on mount. */
  const returnedOutcome = useRef<string | null | undefined>(undefined);
  /** Mirrors `source` for callbacks that must not re-create when it changes. */
  const sourceRef = useRef<MailboxSource>("none");
  const knownIds = useRef<string[]>([]);
  /** The inbox as it stands, so a new mail is read together with the earlier messages of its thread. */
  const itemsRef = useRef<InboxItem[]>([]);
  /** Mail ids whose reply was already sent, so a second pass cannot send it again. */
  const autoSentIds = useRef<Set<string>>(new Set());
  /** Set once the send step exists. Receive runs before that step is declared. */
  const finishDecisionRef = useRef<(mail: InboxMail, decision: MailDecision) => Promise<void>>(async () => undefined);
  /** Thread id to the Gmail history id the desk has read. The server skips threads that have not changed. */
  const threadHistory = useRef<Record<string, string>>({});
  const timers = useRef<number[]>([]);
  /** Bumped on every reset so a slow fleet answer cannot land on a different inbox. */
  const generation = useRef(0);
  /** Null until the server answers once. False means the fleet is not configured, so scripted triage is used. */
  const fleetAvailable = useRef<boolean | null>(null);
  const activeRuns = useRef(0);
  const waitingRuns = useRef<(() => void)[]>([]);

  const later = useCallback((callback: () => void, delay: number) => {
    timers.current.push(window.setTimeout(callback, delay));
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);

  const showToast = useCallback(
    (text: string) => {
      const id = Date.now();
      setToast({ id, text });
      later(() => setToast((current) => (current?.id === id ? null : current)), TOAST_MS);
    },
    [later],
  );

  const resetInbox = useCallback(() => {
    clearTimers();
    generation.current += 1;
    knownIds.current = [];
    threadHistory.current = {};
    setItems([]);
    setToast(null);
  }, [clearTimers]);

  const updateItem = useCallback((id: string, change: (item: InboxItem) => InboxItem) => {
    setItems((current) => current.map((item) => (item.mail.id === id ? change(item) : item)));
  }, []);

  /** Holds a mail back until fewer than MAX_PARALLEL_FLEET_RUNS are in flight. */
  const withFleetSlot = useCallback(async <T,>(task: () => Promise<T>): Promise<T> => {
    if (activeRuns.current >= MAX_PARALLEL_FLEET_RUNS) {
      await new Promise<void>((resolve) => waitingRuns.current.push(resolve));
    }
    activeRuns.current += 1;
    try {
      return await task();
    } finally {
      activeRuns.current -= 1;
      waitingRuns.current.shift()?.();
    }
  }, []);

  /** Real fleet first. Scripted triage only for non-travel mail or when the server has no fleet configured. */
  const decide = useCallback(
    async (mail: InboxMail, force = false): Promise<MailDecision> => {
      const latestBody = requestText(mail.body);
      // A recheck skips the local gate and asks the fleet again. The gate is what mislabelled a real request.
      if (!force && mail.automated) {
        return automatedMailDecision();
      }
      if (!force && (fleetAvailable.current === false || !looksLikeTravelMail(mail.subject, latestBody))) {
        return triageMail(mail);
      }

      const caseCode = caseCodeFor(mail.threadKey);
      // The clock is IST, so "tomorrow" just after midnight is the next Indian day, not the UTC day.
      const received = formatReceivedStamp(mail.receivedAt);
      const earlier = itemsRef.current
        .filter((item) => item.mail.threadKey === mail.threadKey && item.mail.id !== mail.id)
        .map((item) => item.mail);
      const conversation = composeConversation(mail, latestBody, earlier, MAX_PASTED_EMAIL_CHARACTERS);
      const emailText = `${DESK_BRIEF}\nReceived: ${received}\n${conversation}`.slice(0, MAX_PASTED_EMAIL_CHARACTERS);
      try {
        const response = await fetch("/api/desk/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ emailText }),
        });
        if (response.status === 503) {
          fleetAvailable.current = false;
          return triageMail(mail);
        }
        if (response.status === 429) {
          return fleetFailureDecision(caseCode, "The desk is reading too many mails at once. Reopen this mail in a minute.");
        }
        if (!response.ok) {
          return fleetFailureDecision(caseCode, "The Vibrium fleet could not finish reading this mail.");
        }
        fleetAvailable.current = true;
        const { run } = (await response.json()) as { run: FleetRun };
        return decisionFromFleet(caseCode, run);
      } catch {
        return fleetFailureDecision(caseCode, "Could not reach the desk server to read this mail.");
      }
    },
    [],
  );

  /** Every new mail is added as "reading", then the fleet decides the path. No button. */
  const receive = useCallback(
    (mails: InboxMail[]) => {
      const fresh = mails.filter((mail) => !knownIds.current.includes(mail.id));
      if (fresh.length === 0) {
        return;
      }
      knownIds.current = [...knownIds.current, ...fresh.map((mail) => mail.id)];
      const arrivals = fresh.map((mail) => ({ mail, decision: null, read: false, starred: false, approval: null, sent: null, resolution: null }));
      setItems((current) => sortNewestFirst([...arrivals, ...current]));

      const forGeneration = generation.current;
      for (const mail of fresh) {
        later(() => {
          void withFleetSlot(() => decide(mail)).then((decision) => {
            if (generation.current !== forGeneration) {
              return;
            }
            void finishDecisionRef.current(mail, decision);
          });
        }, READING_BEAT_MS);
      }
    },
    [decide, later, showToast, updateItem, withFleetSlot],
  );

  /**
   * One Gmail conversation. Replies you sent join the thread as outgoing mail. A mail you already answered is settled
   * without the fleet. Of the unanswered mails only the newest is read, because it quotes the ones before it.
   */
  const receiveThread = useCallback(
    (thread: GmailThread) => {
      threadHistory.current = { ...threadHistory.current, [thread.id]: thread.historyId };
      const plan = planThread(thread, new Set(knownIds.current));

      const arrivals: InboxItem[] = [
        ...plan.outgoing.map((mail) => newItem(mail, null, null)),
        ...plan.settled.map(({ mail, reason }) => newItem(mail, settledDecision(SETTLED[reason].summary), SETTLED[reason].resolution)),
      ];
      knownIds.current = [...knownIds.current, ...arrivals.map((item) => item.mail.id)];

      // Mails the desk already read stay put, but they close once you answer them or a newer mail replaces them.
      setItems((current) =>
        sortNewestFirst([
          ...arrivals,
          ...current.map((item) => {
            if (item.mail.threadKey !== thread.id || !item.decision || item.resolution) {
              return item;
            }
            const reason = plan.closeExisting(item.mail);
            return reason ? { ...item, resolution: SETTLED[reason].resolution } : item;
          }),
        ]),
      );
      receive(plan.toRead);
    },
    [receive],
  );

  const pollGmail = useCallback(async () => {
    setChecking(true);
    try {
      const response = await fetch("/api/gmail/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ knownThreads: Object.fromEntries(Object.entries(threadHistory.current).slice(-MAX_KNOWN_THREADS_SENT)) }),
      });
      if (response.status === 401) {
        setSource("none");
        resetInbox();
        return;
      }
      if (!response.ok) {
        showToast("Gmail did not answer. Trying again on the next check.");
        return;
      }
      const payload = (await response.json()) as { mailbox: string; threads: GmailThread[] };
      setMailboxAddress(payload.mailbox);
      payload.threads.forEach(receiveThread);
    } catch {
      showToast("Could not reach the desk server. The next check will retry.");
    } finally {
      setChecking(false);
    }
  }, [receiveThread, resetInbox, showToast]);

  useEffect(() => {
    let cancelled = false;
    // Read once: Strict Mode runs this effect twice in development and the first run removes the param.
    if (returnedOutcome.current === undefined) {
      const url = new URL(window.location.href);
      returnedOutcome.current = url.searchParams.get(GMAIL_OUTCOME_PARAM);
      if (returnedOutcome.current) {
        // The outcome only drives a message. Drop it so a refresh does not repeat it.
        url.searchParams.delete(GMAIL_OUTCOME_PARAM);
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
    }
    const outcome = returnedOutcome.current;

    void fetchGmailStatus().then((status) => {
      if (cancelled || !status) {
        return;
      }
      if (status.connected) {
        // Restore what the desk already decided, so a reload does not read the same mail twice.
        const stored = status.email ? loadMailbox(status.email) : null;
        if (stored) {
          knownIds.current = stored.items.map((item) => item.mail.id);
          threadHistory.current = stored.threads;
          setItems(sortNewestFirst(stored.items));
        }
        setMailboxAddress(status.email);
        setSource("gmail");
        setProvider("gmail");
        if (outcome === "connected") {
          showToast(`Connected ${status.email ?? "your Gmail"}. New mail will appear here as it arrives.`);
        }
        return;
      }
      if (outcome && GMAIL_OUTCOME_NOTICES[outcome]) {
        setConnectNotice(GMAIL_OUTCOME_NOTICES[outcome]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  useEffect(() => {
    if (source !== "gmail") {
      return;
    }
    void pollGmail();
    const interval = window.setInterval(() => void pollGmail(), POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [source, pollGmail]);

  useEffect(() => {
    sourceRef.current = source;
  }, [source]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    if (source !== "gmail" || !mailboxAddress) {
      return;
    }
    const timer = window.setTimeout(() => saveMailbox(mailboxAddress, items, threadHistory.current), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [items, source, mailboxAddress]);

  useEffect(() => clearTimers, [clearTimers]);

  const startDemo = useCallback(() => {
    resetInbox();
    setSource("demo");
    setMailboxAddress(DEMO_MAILBOX_ADDRESS);
    demoMailboxMails().forEach((mail, index) => {
      later(() => receive([{ ...mail, receivedAt: new Date().toISOString() }]), 400 + index * DEMO_ARRIVAL_GAP_MS);
    });
  }, [later, receive, resetInbox]);

  /** Gmail goes to Google when the server has OAuth credentials. Otherwise, and for other providers, the demo mailbox opens. */
  const connect = useCallback(
    async (next: MailProvider = "gmail") => {
      setProvider(next);
      setConnectNotice(null);
      if (next === "gmail") {
        const status = await fetchGmailStatus();
        if (status?.configured) {
          window.location.assign("/api/gmail/connect");
          return;
        }
      }
      startDemo();
    },
    [startDemo],
  );

  const disconnect = useCallback(async () => {
    if (source === "gmail") {
      await fetch("/api/gmail/disconnect", { method: "POST" }).catch(() => undefined);
      if (mailboxAddress) {
        clearMailbox(mailboxAddress);
      }
    }
    resetInbox();
    setMailboxAddress(null);
    setSource("none");
  }, [mailboxAddress, resetInbox, source]);

  const deliverTestMail = useCallback(
    (raw: string) => {
      receive([parseRawEmail(raw, `test-${Date.now()}`)]);
      showToast("Test mail delivered to the inbox.");
    },
    [receive, showToast],
  );

  /** The session ended while sending: go back to the connect screen like a failed poll does. */
  const handleSignedOut = useCallback(() => {
    setSource("none");
    resetInbox();
  }, [resetInbox]);

  /**
   * Sends the (possibly edited) drafted reply. On Gmail the mail really goes out and the case closes only if Gmail accepted it.
   * The demo inbox has no outbound mail, so there it only records the send.
   */
  const sendReply = useCallback(
    async (id: string, body: string): Promise<string | null> => {
      if (sourceRef.current !== "gmail") {
        updateItem(id, (item) => ({ ...item, resolution: "Drafted reply sent by you" }));
        showToast("Message sent");
        return null;
      }
      const result = await postOutgoingMail({ kind: "reply", replyToMessageId: id, body });
      if (!result.ok) {
        if (result.message === SEND_ERROR_MESSAGES[401]) {
          handleSignedOut();
        }
        return result.message;
      }
      // The reply joins the conversation it answers, the way Gmail shows it. The next check finds it again and skips it.
      const outgoing: InboxMail = {
        id: result.message.id,
        threadKey: result.message.threadId,
        from: mailboxAddress ?? "",
        to: result.message.to,
        cc: "",
        subject: result.sent.subject ?? "",
        receivedAt: result.sent.sentAt,
        body: result.sent.body,
        outgoing: true,
      };
      knownIds.current = [...knownIds.current, outgoing.id];
      setItems((current) =>
        sortNewestFirst([
          newItem(outgoing, null, null),
          ...current.map((item) => (item.mail.id === id ? { ...item, resolution: "Reply sent by you from Gmail" } : item)),
        ]),
      );
      showToast("Reply sent from Gmail");
      return null;
    },
    [handleSignedOut, mailboxAddress, showToast, updateItem],
  );

  /** A new mail from the connected Gmail account. Returns an error message, or null when Gmail accepted it. */
  const sendNew = useCallback(
    async (to: string, subject: string, body: string): Promise<string | null> => {
      const result = await postOutgoingMail({ kind: "new", to, subject, body });
      if (!result.ok) {
        if (result.message === SEND_ERROR_MESSAGES[401]) {
          handleSignedOut();
        }
        return result.message;
      }
      showToast(`Mail sent to ${to}`);
      return null;
    },
    [handleSignedOut, showToast],
  );

  const markRead = useCallback((id: string) => updateItem(id, (item) => ({ ...item, read: true })), [updateItem]);

  const toggleStar = useCallback(
    (id: string) => updateItem(id, (item) => ({ ...item, starred: !item.starred })),
    [updateItem],
  );

  /**
   * The manager's answer. Approve releases the held payload to TravelOne. Reject closes the case.
   * In the demo this button stands in for the manager's reply mail, which the fleet reads on the same case.
   */
  const decideApproval = useCallback(
    (id: string, verdict: ManagerVerdict) => {
      updateItem(id, (item) => ({
        ...item,
        approval: verdict,
        resolution: verdict === "rejected" ? "Manager rejected the fare. Nothing was ticketed" : item.resolution,
      }));
      showToast(verdict === "approved" ? "Manager approved. Payload released to TravelOne" : "Manager rejected. Case closed");
    },
    [showToast, updateItem],
  );

  /**
   * Records the fleet's decision and, when the reply is clean, sends it. On Gmail the mail really goes out.
   * The demo inbox has no outbound mail, so there it only records the send. A reload never reaches this:
   * a mail that already has a reply is restored from the cache and is not read again.
   */
  const finishDecision = useCallback(
    async (mail: InboxMail, decision: MailDecision) => {
      const planned = autoSend(decision);
      if (!planned || sourceRef.current !== "gmail") {
        updateItem(mail.id, (item) =>
          item.decision === null
            ? {
                ...item,
                decision,
                sent: planned,
                resolution: planned && decision.outcome === "draft_ready" ? AUTO_SENT_RESOLUTION : item.resolution,
              }
            : item,
        );
        if (planned) {
          showToast(`Anika replied to ${senderName(mail.from)}`);
        }
        return;
      }
      if (autoSentIds.current.has(mail.id)) {
        updateItem(mail.id, (item) => (item.decision === null ? { ...item, decision } : item));
        return;
      }
      autoSentIds.current.add(mail.id);
      const result = await postOutgoingMail({ kind: "reply", replyToMessageId: mail.id, body: planned.body });
      if (!result.ok) {
        autoSentIds.current.delete(mail.id);
        updateItem(mail.id, (item) => ({ ...item, decision }));
        if (result.message === SEND_ERROR_MESSAGES[401]) {
          handleSignedOut();
        } else {
          showToast(`${result.message} The draft is still here.`);
        }
        return;
      }
      const outgoing: InboxMail = {
        id: result.message.id,
        threadKey: result.message.threadId,
        from: mailboxAddress ?? "",
        to: result.message.to,
        cc: "",
        subject: result.sent.subject ?? planned.subject ?? "",
        receivedAt: result.sent.sentAt,
        body: planned.body,
        outgoing: true,
      };
      knownIds.current = [...knownIds.current, outgoing.id];
      setItems((current) =>
        sortNewestFirst([
          newItem(outgoing, null, null),
          ...current.map((item) =>
            item.mail.id === mail.id
              ? {
                  ...item,
                  decision,
                  sent: { ...planned, sentAt: result.sent.sentAt },
                  resolution: decision.outcome === "draft_ready" ? AUTO_SENT_RESOLUTION : item.resolution,
                }
              : item,
          ),
        ]),
      );
      showToast(`Anika replied to ${senderName(mail.from)}`);
    },
    [handleSignedOut, mailboxAddress, showToast, updateItem],
  );
  finishDecisionRef.current = finishDecision;

  /** Reads one mail again. Used when a real request was left as "not travel". The fleet runs even if the local gate rejected it. */
  const recheck = useCallback(
    (id: string) => {
      const mail = itemsRef.current.find((item) => item.mail.id === id)?.mail;
      if (!mail) {
        return;
      }
      updateItem(id, (item) => ({ ...item, decision: null, resolution: null, sent: null, approval: null }));
      const forGeneration = generation.current;
      void withFleetSlot(() => decide(mail, true)).then(async (decision) => {
        if (generation.current !== forGeneration) {
          return;
        }
        await finishDecisionRef.current(mail, decision);
        if (decision.outcome === "not_travel") {
          showToast("Checked again. Still not a travel request.");
        }
      });
    },
    [decide, showToast, updateItem, withFleetSlot],
  );

  /** The human step on an exception. The case moves to Handled and records what the person did. */
  const resolve = useCallback(
    (id: string, resolution: string, toastText: string) => {
      updateItem(id, (item) => ({ ...item, resolution }));
      showToast(toastText);
    },
    [showToast, updateItem],
  );

  return {
    source,
    provider,
    mailboxAddress,
    items,
    checking,
    toast,
    connectNotice,
    dismissToast: () => setToast(null),
    checkNow: pollGmail,
    connect,
    disconnect,
    deliverTestMail,
    sendReply,
    sendNew,
    markRead,
    toggleStar,
    resolve,
    recheck,
    decideApproval,
  };
}

/** An item that needs no fleet read: your own sent mail (no decision) or a mail already settled in Gmail. */
function newItem(mail: InboxMail, decision: MailDecision | null, resolution: string | null): InboxItem {
  return { mail, decision, read: true, starred: false, approval: null, sent: null, resolution };
}

const AUTO_SENT_RESOLUTION = "Reply sent automatically by Anika";

/**
 * The desk answers on its own when the fleet has a clean reply and raised no exception: a quotation,
 * a clarifying question, a fare-change notice, a cancellation acknowledgement or the "sent for approval" note. Escalations, policy
 * blocks and the TravelOne ticketing handoff come back as "needs you" and are never sent. Only replies
 * from the live fleet are sent. On Gmail this reply is sent through the connected account. The demo inbox only records it.
 */
function autoSend(decision: MailDecision): SentReply | null {
  if ((decision.outcome !== "draft_ready" && decision.outcome !== "awaiting_approval") || !decision.live || !decision.draftReply) {
    return null;
  }
  return { by: "anika", subject: decision.live.replySubject, body: decision.draftReply, sentAt: new Date().toISOString() };
}

export function outcomeOf(item: InboxItem): MailOutcome | null {
  if (!item.decision) {
    return null;
  }
  if (item.resolution) {
    return "handled";
  }
  // Approved: the desk has its approval, and ticketing on TravelOne is the one step left for a person.
  if (item.decision.outcome === "awaiting_approval" && item.approval === "approved") {
    return "needs_you";
  }
  return item.decision.outcome;
}

function sortNewestFirst(items: InboxItem[]): InboxItem[] {
  return [...items].sort((left, right) => right.mail.receivedAt.localeCompare(left.mail.receivedAt));
}
