import type { FleetRun } from "../lib/fleet/types";
import { hasRegionalTravelScript, isAutomatedNotice, isUnsupportedLanguageRequest, mentionsCityPair } from "./mail-guards";
import {
  INTENT_LABELS,
  MAX_PASTED_EMAIL_CHARACTERS,
  previewDeskEmail,
  type DeskPreview,
  type FleetStepResult,
  type TravelIntent,
} from "./corporate-desk";

/**
 * Every mail that lands in the connected inbox goes through this, with no button.
 * The fleet decides the path. The outcome says whether a person still has to act.
 */

export interface InboxMail {
  id: string;
  threadKey: string;
  from: string;
  to: string;
  cc: string;
  subject: string;
  receivedAt: string;
  body: string;
  /** Gmail web link for the source mail. Absent on the demo mailbox. */
  sourceUrl?: string;
  /** Scripted bullets for a demo thread. Real mail uses the generic path bullets. */
  scriptedBullets?: string[];
  /** True for mail sent from the connected mailbox, such as a reply. Outgoing mail is shown in its thread and never read by the fleet. */
  outgoing?: boolean;
  /** Auto-reply, bounce, read receipt, or calendar response. Shown, never read by the fleet. */
  automated?: boolean;
}

export type MailOutcome = "needs_you" | "awaiting_approval" | "draft_ready" | "waiting" | "handled" | "not_travel";

export const OUTCOME_ORDER: MailOutcome[] = ["needs_you", "awaiting_approval", "draft_ready", "waiting", "handled", "not_travel"];

export const OUTCOME_LABELS: Record<MailOutcome, string> = {
  needs_you: "Needs you",
  awaiting_approval: "Awaiting manager",
  draft_ready: "Draft ready",
  waiting: "Waiting on TravelOne",
  handled: "Handled",
  not_travel: "Not travel",
};

export interface TripFacts {
  route: string | null;
  date: string | null;
  cabin: string | null;
  timing: string | null;
  passengers: string | null;
  costCentre: string | null;
}

/**
 * What the reporting manager is asked to approve. Nothing is released to TravelOne until they approve this exact fare.
 * The manager is a role on the client profile. No address is invented here.
 */
export interface ApprovalRequest {
  traveller: string;
  route: string;
  date: string;
  flight: string;
  fare: number | null;
  costCentre: string | null;
  reason: string;
}

/** What the real Vibrium worker fleet returned for a mail. Absent when the scripted triage decided. */
export interface LiveFleet {
  run: FleetRun;
  steps: FleetStepResult[];
  replySubject: string | null;
}

export interface MailDecision {
  outcome: MailOutcome;
  caseCode: string | null;
  intentLabel: string;
  summary: string;
  automated: string[];
  humanAction: string | null;
  nextAutomatic: string | null;
  draftReply: string | null;
  trip: TripFacts | null;
  preview: DeskPreview | null;
  live?: LiveFleet | null;
  /** Set when the manager has to approve before the payload is released. */
  approval?: ApprovalRequest | null;
  /** The fleet failed on this mail. The result is not saved, so a reload reads the mail again. */
  retryable?: boolean;
}

/**
 * First gate, before any agent runs. Soft trip words alone are weak; flight/ticket/route signals, or a
 * named city trip, let the mail through. The classifier still decides corporate vs suppress.
 */
const TRAVEL_SIGNALS =
  /\b(flights?|airlines?|airfares?|pnr|(?:e-)?tickets?|ticketing|itinerar(?:y|ies)|one[- ]way|round[- ]trip|pax|economy class|business class|travel desk|corporate travel|ticket booking|book(?:ing)?(?:\s+a)?\s+(?:flight|ticket)|indigo|air india|vistara|akasa|spicejet)\b/i;

/** Bulk and promotional mail is never a desk request, even when it mentions flights. */
const BULK_SIGNALS =
  /\b(unsubscribe|view in browser|newsletter|limited[- ]time offer|\d{1,3}% off|flash sale|lottery|you(?:'ve| have) won|claim your (?:prize|reward)|click here to (?:claim|win))\b/i;

const ROUTE_CODES = /\b([A-Z]{3})\s*(?:-|–|—|→|to)\s*([A-Z]{3})\b/;
/** Cities the gate recognises. Unknown cities still pass when TRAVEL_SIGNALS or trip-to-city hits. */
const CITY_NAME =
  "delhi|new delhi|mumbai|bombay|mubai|bangalore|bengaluru|banglore|hyderabad|hydrabad|chennai|madras|kolkata|calcutta|pune|ahmedabad|goa|kochi|cochin|gurgaon|gurugram|guwahati|gauhati|maldives|male";
const CITY_TO_CITY = new RegExp(`\\b(?:${CITY_NAME})\\b\\s+to\\s+\\b(?:${CITY_NAME})\\b`, "i");
/** "trip to Guwahati", "holiday in Maldives", "flights for Bangalore" — destination-only asks. */
const TRIP_TO_CITY = new RegExp(
  `\\b(?:trip|travel|flight|flights|holiday|visit|ticket|tickets|booking)\\s+(?:to|for|in)\\s+(?:${CITY_NAME})\\b`,
  "i",
);
const ROUTE_WORDS = /\bfrom\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)(?:\s*\([A-Z]{3}\))?\s+to\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/;
const ROUTE_FIELDS = /^from:\s*([A-Za-z ]+?)(?:\s*\([A-Z]{3}\))?\s*$[\s\S]*?^to:\s*([A-Za-z ]+?)(?:\s*\([A-Z]{3}\))?\s*$/im;
const DATE_TEXT =
  /\b\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+20\d{2})?\b/gi;
const CABIN_TEXT = /\b(premium economy|economy|business|first class)\b/i;
const TIMING_TEXT = /\b((?:around\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)|early morning|morning|afternoon|evening|night|red[- ]eye)\b/i;
const PASSENGER_TEXT = /\b(\d{1,2})\s*(?:pax|passengers?|travell?ers?)\b|\b(?:passengers?|pax)\s*:\s*(\d{1,2})\b/i;
const COST_CENTRE_TEXT = /\b(CC-\d{3,6})\b/i;

const DESK_SIGNATURE = "Corporate Travel Desk";

/** Fixed case codes for the demo book threads, so the queue matches the Command Center. */
const KNOWN_CASE_CODES: Record<string, string> = {
  "demo-ananya-del-bom": "CT-BT-1042",
  "demo-vikram-blr-hyd": "CT-BT-1048",
  "demo-fyi-ananya": "CT-BT-1051",
};

export function triageMail(mail: InboxMail): MailDecision {
  const caseCode = caseCodeFor(mail.threadKey);
  const latestBody = requestText(mail.body);
  const threadText = composeThreadText(mail, latestBody).slice(0, MAX_PASTED_EMAIL_CHARACTERS);

  if (!looksLikeTravelMail(mail.subject, latestBody)) {
    return {
      outcome: "not_travel",
      caseCode: null,
      intentLabel: "Not a travel request",
      summary: "Intent Router read the mail and found no corporate travel ask, so the desk left it alone. No reply, no agent woke up and no case was opened.",
      automated: ["Read by Intent Router", "No case opened"],
      humanAction: null,
      nextAutomatic: null,
      draftReply: null,
      trip: null,
      preview: null,
    };
  }

  const preview = previewDeskEmail(threadText, mail.scriptedBullets);
  if ("message" in preview) {
    return {
      outcome: "needs_you",
      caseCode,
      intentLabel: "Could not read",
      summary: "The mail was too short or too long for the fleet to read safely, so nothing ran.",
      automated: ["Read by Intent Router"],
      humanAction: "Read the mail yourself and decide the path.",
      nextAutomatic: null,
      draftReply: null,
      trip: null,
      preview: null,
    };
  }

  const extracted = extractTrip(latestBody);
  const trip = Object.values(extracted).some((value) => value !== null) ? extracted : null;
  return {
    caseCode,
    intentLabel: INTENT_LABELS[preview.intent],
    summary: preview.pathSummary,
    trip,
    preview,
    ...decisionFor(preview.intent, caseCode, mail, trip),
  };
}

function decisionFor(
  intent: TravelIntent,
  caseCode: string,
  mail: InboxMail,
  trip: TripFacts | null,
): Pick<MailDecision, "outcome" | "automated" | "humanAction" | "nextAutomatic" | "draftReply"> {
  const linked = `Linked to case ${caseCode}`;
  const greeting = `Hi ${senderFirstName(mail.from)},`;

  switch (intent) {
    case "new_request":
      return {
        outcome: "waiting",
        automated: ["Classified as a new request", "Trip read from the mail", linked, "Client policy applied"],
        humanAction: null,
        nextAutomatic:
          "Meera runs the TravelOne search and Anika drafts the quotation straight away. Nothing is ticketed.",
        draftReply: null,
      };
    case "modification":
      return {
        outcome: "waiting",
        automated: ["Classified as a change", "New preference read from the mail", linked, "Earlier option kept unbooked"],
        humanAction: null,
        nextAutomatic: "Meera searches again and Anika drafts a revised quotation straight away.",
        draftReply: null,
      };
    case "confirmation":
      return {
        outcome: "needs_you",
        automated: ["Classified as a confirmation", "Selected option read from the thread", linked],
        humanAction:
          "Ticket the selected option on TravelOne yourself. Fare revalidation and the booking API are later phases, so the fleet stops here.",
        nextAutomatic: null,
        draftReply: null,
      };
    case "clarification":
      return {
        outcome: "draft_ready",
        automated: ["Classified as incomplete", "Search held back on purpose", linked, "Question drafted by Anika"],
        humanAction: "Send the drafted question. The mailbox is connected read-only, so the fleet cannot send it.",
        nextAutomatic: "When the reply with the missing details lands, the fleet picks it up on the same case.",
        draftReply: [
          greeting,
          "",
          `Thanks for the request${trip?.route ? ` for ${trip.route}` : ""}. Before we search, please share ${missingFieldsText(trip)}.`,
          "",
          "Regards,",
          DESK_SIGNATURE,
        ].join("\n"),
      };
    case "cancellation":
      return {
        outcome: "draft_ready",
        automated: ["Classified as a cancellation", "Booking work stopped on the case", linked, "Acknowledgement drafted by Anika"],
        humanAction: "Send the drafted acknowledgement. The mailbox is connected read-only, so the fleet cannot send it.",
        nextAutomatic: null,
        draftReply: [
          greeting,
          "",
          "Noted. We have stopped work on this request and nothing has been booked.",
          "",
          "Regards,",
          DESK_SIGNATURE,
        ].join("\n"),
      };
    case "fyi_internal":
      return {
        outcome: "handled",
        automated: ["Classified as internal FYI", linked, "No reply and no search, on purpose"],
        humanAction: null,
        nextAutomatic: null,
        draftReply: null,
      };
  }
}

function missingFieldsText(trip: TripFacts | null): string {
  const missing = [
    trip?.date ? null : "the travel date",
    trip?.route ? null : "the route",
    trip?.timing ? null : "a preferred departure time",
  ].filter((item): item is string => item !== null);
  if (missing.length === 0) {
    return "any missing trip details";
  }
  if (missing.length === 1) {
    return missing[0];
  }
  return `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}`;
}

export function looksLikeTravelMail(subject: string, body: string): boolean {
  if (BULK_SIGNALS.test(subject) || BULK_SIGNALS.test(body) || isAutomatedNotice(subject, body)) {
    return false;
  }
  const text = `${subject}\n${body}`;
  return (
    TRAVEL_SIGNALS.test(subject) ||
    TRAVEL_SIGNALS.test(body) ||
    ROUTE_CODES.test(body) ||
    CITY_TO_CITY.test(text) ||
    TRIP_TO_CITY.test(text) ||
    mentionsCityPair(text) ||
    hasRegionalTravelScript(text) ||
    isUnsupportedLanguageRequest(text)
  );
}

/** An automated notice is kept in the thread and never answered. */
export function automatedMailDecision(): MailDecision {
  return {
    outcome: "not_travel",
    caseCode: null,
    intentLabel: "Not a travel request",
    summary: "This is an automatic message, so the desk left it alone. No reply was sent.",
    automated: ["Recognised as an automatic message", "No reply, no case"],
    humanAction: null,
    nextAutomatic: null,
    draftReply: null,
    trip: null,
    preview: null,
  };
}

/**
 * The request, without the quoted chain and without the sender's signature. A signature starts at a line that is
 * only "--", and the tracking links under it are not part of the ask. What remains is what the desk classifies.
 */
export function requestText(body: string): string {
  const lines = stripQuotedReply(body).split(/\r?\n/);
  const kept: string[] = [];
  for (const line of lines) {
    if (/^--\s*$/.test(line.trim())) {
      break;
    }
    kept.push(line.replace(/<https?:\/\/[^>\s]+>/gi, "").replace(/https?:\/\/\S+/gi, ""));
  }
  return kept.join("\n").replace(/[ \t]+\n/g, "\n").trim();
}

export function extractTrip(body: string): TripFacts {
  const codes = body.match(ROUTE_CODES);
  const words = body.match(ROUTE_WORDS) ?? body.match(ROUTE_FIELDS);
  const route = codes ? `${codes[1]} → ${codes[2]}` : words ? `${words[1].trim()} → ${words[2].trim()}` : null;
  const dates = body.match(DATE_TEXT);
  const passengers = body.match(PASSENGER_TEXT);
  return {
    route,
    date: dates ? Array.from(new Set(dates)).join(", ") : null,
    cabin: body.match(CABIN_TEXT)?.[1] ?? null,
    timing: body.match(TIMING_TEXT)?.[1] ?? null,
    passengers: passengers ? (passengers[1] ?? passengers[2]) : null,
    costCentre: body.match(COST_CENTRE_TEXT)?.[1]?.toUpperCase() ?? null,
  };
}

/** Trip chips from what the extraction worker returned, instead of from regexes over the body. */
export function extractTripFromFleet(extraction: Record<string, unknown>): TripFacts | null {
  const pick = (value: unknown): string | null => (typeof value === "string" && value.trim() !== "" ? value.trim() : null);
  const place = (airport: unknown, city: unknown) => pick(airport) ?? pick(city);
  const origin = place(extraction.originAirport, extraction.originCity);
  const destination = place(extraction.destinationAirport, extraction.destinationCity);
  const passengers = Number(extraction.passengers);

  const trip: TripFacts = {
    route: origin && destination ? `${origin} → ${destination}` : null,
    date: pick(extraction.departureDate),
    cabin: pick(extraction.cabin),
    timing: pick(extraction.preferredTimeWindow),
    passengers: Number.isFinite(passengers) && passengers > 0 ? String(passengers) : null,
    costCentre: pick(extraction.costCentre),
  };
  return Object.values(trip).some((value) => value !== null) ? trip : null;
}

/**
 * The new text only. Quoted history must not be read as a new request.
 * Gmail wraps the address, so "On … wrote:" often spans two lines.
 */
export function stripQuotedReply(body: string): string {
  const lines = body.split(/\r?\n/);
  const kept: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    const next = lines[index + 1]?.trim() ?? "";
    if (
      /^On .+wrote:\s*$/.test(trimmed) ||
      (/^On .+\S/.test(trimmed) && /wrote:\s*$/.test(next)) ||
      /^-{2,}\s*Original Message/i.test(trimmed) ||
      /^_{10,}$/.test(trimmed)
    ) {
      break;
    }
    if (line.trimStart().startsWith(">")) {
      continue;
    }
    kept.push(line);
  }
  return kept.join("\n").trim();
}

export function composeThreadText(mail: InboxMail, latestBody: string): string {
  const headers = [`From: ${mail.from}`, `To: ${mail.to}`];
  if (mail.cc) {
    headers.push(`Cc: ${mail.cc}`);
  }
  headers.push(`Subject: ${mail.subject}`);
  return `${headers.join("\n")}\n\n${latestBody}`;
}

const THREAD_NOTE =
  "This is a reply in an existing thread. Details already stated in the earlier messages are known. " +
  "Changing the time, date or airline revises the quotation already sent. It is not a new booking and not a change to a ticketed booking. " +
  "Do not ask again for the route, the date, the traveller's name or a booking reference when the thread already has them. " +
  "Search again with the changed preference and send the revised options.";

/**
 * The newest message, plus the earlier messages of the same thread, oldest first.
 * The newest message is kept whole. Older messages are dropped from the front if the text would exceed the limit.
 */
export function composeConversation(mail: InboxMail, latestBody: string, earlier: InboxMail[], limit: number): string {
  const newest = `--- Newest message ---\n${composeThreadText(mail, latestBody)}`;
  if (earlier.length === 0) {
    return newest.slice(0, limit);
  }
  const blocks = [...earlier]
    .sort((left, right) => left.receivedAt.localeCompare(right.receivedAt))
    .map((prior) => {
      const who = prior.outgoing ? "Desk (already sent)" : "Traveller";
      return `--- Earlier message from ${who}, ${prior.receivedAt} ---\nSubject: ${prior.subject}\n${stripQuotedReply(prior.body)}`;
    });
  let history = blocks.join("\n\n");
  const head = `${THREAD_NOTE}\n\n`;
  while (blocks.length > 1 && head.length + history.length + newest.length + 2 > limit) {
    blocks.shift();
    history = blocks.join("\n\n");
  }
  return `${head}${history}\n\n${newest}`.slice(0, limit);
}

export function caseCodeFor(threadKey: string): string {
  const known = KNOWN_CASE_CODES[threadKey];
  if (known) {
    return known;
  }
  let hash = 0;
  for (const character of threadKey) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return `CT-BT-${2000 + (hash % 8000)}`;
}

export function senderName(from: string): string {
  const display = from.match(/^\s*"?([^"<]+?)"?\s*</)?.[1]?.trim();
  if (display) {
    return display;
  }
  const local = from.match(/([^\s<@]+)@/)?.[1] ?? from;
  const parts = local.split(/[._-]+/).filter(Boolean);
  // Role prefixes such as "ea" in ea.rahul@ are not part of the name.
  const named = parts.filter((part) => part.length > 2);
  return (named.length > 0 ? named : parts)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

function senderFirstName(from: string): string {
  return senderName(from).split(" ")[0] || "there";
}
