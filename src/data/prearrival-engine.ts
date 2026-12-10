/**
 * Pre-arrival rules engine (BRD: Pre-Arrival & Guest Verification).
 * Pure functions: readiness checklist, touchpoint schedule, and automated ID checks.
 */
import { addDays, fmtDate, fromMs, toMs } from "./booking-engine";

export { fmtDate, DESK_NOW } from "./booking-engine";

export const PA_RULES = {
  welcomeDaysBefore: 7,
  assistDaysBefore: 3,
  reminderDaysBefore: 2,
  dayBeforeTime: "18:00",
  lateBookingCallMinHours: 24,
  lateArrivalTime: "22:00",
  minVerifyAge: 18,
  minCheckinAge: 18,
  authThreshold: 0.8,
  authReviewFloor: 0.6,
  nameThreshold: 0.85,
  faceThreshold: 0.85,
  passportValidityMonths: 6,
  maxAttempts: 3,
  reviewSlaHours: 4,
  transferBufferMin: 45,
  driverDetailsHours: 3,
  authorityAlertHours: 6,
};

/* ---------- guests and documents ---------- */

export type VerifState =
  | "not_started"
  | "in_progress"
  | "submitted"
  | "verified"
  | "needs_review"
  | "review_passed"
  | "failed"
  | "desk_verified"
  | "expired";

export const VERIF_LABELS: Record<VerifState, string> = {
  not_started: "Link not opened",
  in_progress: "In progress",
  submitted: "Checks running",
  verified: "Verified",
  needs_review: "In review",
  review_passed: "Review passed",
  failed: "Verify at desk",
  desk_verified: "Desk verified",
  expired: "Link expired",
};

export type DocType = "National ID" | "Passport" | "Driving licence" | "Aadhaar";

export interface DocCapture {
  type: DocType;
  numberMasked: string;
  expiry: string | null;
  nameOnDoc: string;
  dob: string;
  authenticity: number;
  imageOk: boolean;
  attempts: number;
  duplicateOf?: string;
  faceConsent?: boolean;
  faceScore?: number;
}

export interface GuestRec {
  name: string;
  age: number;
  nationality: string;
  foreign: boolean;
  verification: VerifState;
  doc?: DocCapture;
  note?: string;
}

/* ---------- readiness (BR-PA-010, 025) ---------- */

export type TaskId = "BALANCE" | "ARRIVAL" | "GUESTS" | "PREFS" | "CHECKIN" | "DOCS" | "ADDONS" | "INCIDENTALS";
export type TaskStatus = "done" | "open" | "na";

export interface Task {
  id: TaskId;
  label: string;
  status: TaskStatus;
  optional?: boolean;
  detail: string;
}

export type Readiness = "ready" | "almost" | "action";

export const READINESS_LABELS: Record<Readiness, string> = { ready: "Ready", almost: "Almost ready", action: "Action needed" };

export interface TravellerDoc {
  name: string;
  passportExpiry: string | null;
  nameOnTicket: string;
  nameOnPassport: string | null;
  submitted: boolean;
}

export interface Arrival {
  ref: string;
  kind: "stay" | "package";
  title: string;
  place: string;
  leadGuest: string;
  phone: string;
  language: string;
  /** Arrival or departure date (YYYY-MM-DD). */
  arrive: string;
  depart: string;
  bookedAt: string;
  party: string;
  currency: string;
  balanceDue: number;
  balancePaid: boolean;
  balanceDueDate?: string;
  window?: string;
  transport?: string;
  guestsConfirmed: boolean;
  prefs?: string;
  addonsOffered: boolean;
  addonsAccepted: string[];
  incidentals?: { amount: number; confirmed: boolean };
  guests: GuestRec[];
  checkinTime: string;
  note?: string;
  /** Packages */
  supplierDeadline?: string;
  flightArrival?: string;
  travellers?: TravellerDoc[];
  destination?: string;
  returnDate?: string;
}

const DONE_STATES: VerifState[] = ["verified", "review_passed", "desk_verified"];

export function adultsOf(arrival: Arrival): GuestRec[] {
  return arrival.guests.filter((g) => g.age >= PA_RULES.minVerifyAge);
}

export function checkinComplete(arrival: Arrival): boolean {
  const adults = adultsOf(arrival);
  return adults.length > 0 && adults.every((g) => DONE_STATES.includes(g.verification));
}

export function docsIssues(arrival: Arrival): { traveller: string; issue: string }[] {
  const issues: { traveller: string; issue: string }[] = [];
  const returnDate = arrival.returnDate ?? arrival.depart;
  for (const t of arrival.travellers ?? []) {
    if (!t.submitted) {
      continue;
    }
    if (t.nameOnPassport && t.nameOnPassport.toLowerCase() !== t.nameOnTicket.toLowerCase()) {
      issues.push({ traveller: t.name, issue: `name on ticket "${t.nameOnTicket}" does not match the passport "${t.nameOnPassport}"` });
    }
    if (t.passportExpiry) {
      const need = addMonths(returnDate, PA_RULES.passportValidityMonths);
      if (toMs(t.passportExpiry) < toMs(need)) {
        issues.push({ traveller: t.name, issue: `passport expires ${fmtDate(t.passportExpiry)}, less than ${PA_RULES.passportValidityMonths} months after return` });
      }
    }
  }
  return issues;
}

export function addMonths(date: string, months: number): string {
  const d = new Date(toMs(date));
  d.setUTCMonth(d.getUTCMonth() + months);
  return fromMs(d.getTime()).slice(0, 10);
}

export function tasksOf(arrival: Arrival): Task[] {
  const isStay = arrival.kind === "stay";
  const tasks: Task[] = [];
  tasks.push({
    id: "BALANCE",
    label: "Balance paid",
    status: arrival.balanceDue > 0 ? (arrival.balancePaid ? "done" : "open") : "na",
    detail: arrival.balanceDue > 0 ? (arrival.balancePaid ? "Payment confirmed by the gateway" : `Due ${arrival.balanceDueDate ?? "before arrival"}, link on WhatsApp`) : "Nothing due",
  });
  tasks.push({
    id: "ARRIVAL",
    label: isStay ? "Arrival details" : "Flight details",
    status: isStay ? (arrival.window ? "done" : "open") : arrival.flightArrival ? "done" : "open",
    detail: isStay ? (arrival.window ? `${arrival.window}${arrival.transport ? ` · ${arrival.transport}` : ""}` : "Arrival window and transport not given yet") : arrival.flightArrival ? `Lands ${fmtDate(arrival.flightArrival, true)}` : "Flight details missing",
  });
  tasks.push({ id: "GUESTS", label: "Guests confirmed", status: arrival.guestsConfirmed ? "done" : "open", detail: arrival.guestsConfirmed ? arrival.party : "Guest count and ages to confirm" });
  tasks.push({ id: "PREFS", label: "Preferences and requests", status: arrival.prefs ? "done" : "open", optional: true, detail: arrival.prefs ?? "Optional, asked at A − 3" });
  if (isStay) {
    const adults = adultsOf(arrival);
    const done = adults.filter((g) => DONE_STATES.includes(g.verification)).length;
    tasks.push({ id: "CHECKIN", label: "Online check-in and ID", status: checkinComplete(arrival) ? "done" : "open", detail: `${done} of ${adults.length} adult guests verified` });
  } else {
    const t = arrival.travellers ?? [];
    const issues = docsIssues(arrival);
    const submitted = t.filter((x) => x.submitted).length;
    tasks.push({ id: "DOCS", label: "Traveller documents", status: submitted === t.length && issues.length === 0 ? "done" : "open", detail: issues.length > 0 ? `${issues.length} issue${issues.length === 1 ? "" : "s"} to fix before ${fmtDate(arrival.supplierDeadline ?? arrival.depart)}` : `${submitted} of ${t.length} travellers submitted, deadline ${fmtDate(arrival.supplierDeadline ?? arrival.depart)}` });
  }
  tasks.push({ id: "ADDONS", label: "Add-ons offered", status: arrival.addonsOffered ? "done" : "open", optional: true, detail: arrival.addonsAccepted.length > 0 ? `Accepted: ${arrival.addonsAccepted.join(", ")}` : arrival.addonsOffered ? "Offered, none taken" : "Offered at A − 7 and A − 3" });
  if (arrival.incidentals) {
    tasks.push({ id: "INCIDENTALS", label: "Incidentals guarantee", status: arrival.incidentals.confirmed ? "done" : "open", detail: arrival.incidentals.confirmed ? "Pre-authorisation confirmed" : "Pre-authorisation link not yet paid" });
  }
  return tasks;
}

/** Ready, almost ready (only optional or non-blocking tasks open), or action needed (balance, verification or documents open). */
export function readinessOf(arrival: Arrival): Readiness {
  const tasks = tasksOf(arrival);
  const open = tasks.filter((t) => t.status === "open");
  if (open.some((t) => t.id === "BALANCE" || t.id === "CHECKIN" || t.id === "DOCS")) {
    return "action";
  }
  return open.length > 0 ? "almost" : "ready";
}

/* ---------- touchpoints (BR-PA-011 to 014) ---------- */

export type TouchStatus = "sent" | "scheduled" | "skipped";

export interface Touchpoint {
  id: string;
  name: string;
  at: string;
  channel: string;
  status: TouchStatus;
  note?: string;
}

export function touchpointPlan(arrival: Arrival, now: string): Touchpoint[] {
  const raw: Omit<Touchpoint, "status">[] = [];
  const open = (id: TaskId) => tasksOf(arrival).find((t) => t.id === id)?.status === "open";
  const skipIfDone: Record<string, boolean> = {};
  const add = (id: string, name: string, at: string, channel: string, skip?: string) => {
    raw.push({ id, name, at, channel, note: skip });
    skipIfDone[`${id}@${at}`] = Boolean(skip);
  };
  const A = arrival.arrive;
  const D = arrival.depart;
  const nowMs = toMs(now);

  if (arrival.kind === "stay") {
    add("PA-01", "Welcome and online check-in link", addDays(A, -PA_RULES.welcomeDaysBefore, "10:00"), "WhatsApp");
    add("PA-02", "Arrival details and add-ons", addDays(A, -PA_RULES.assistDaysBefore, "10:00"), "WhatsApp", open("ARRIVAL") ? undefined : "Arrival time already given");
    const anyOpen = open("BALANCE") || open("CHECKIN") || open("ARRIVAL");
    add("PA-03", "Pre-arrival assist call", addDays(A, -PA_RULES.assistDaysBefore, "11:00"), "AI call", anyOpen ? undefined : "All tasks done");
    add("PA-04", "Online check-in reminder", addDays(A, -PA_RULES.reminderDaysBefore, "10:00"), "WhatsApp", open("CHECKIN") ? undefined : "Online check-in complete");
    add("PA-05", "Day before", addDays(A, -1, PA_RULES.dayBeforeTime), "WhatsApp");
    add("G-15", "Arrival check call", addDays(A, 0, "20:00"), "AI call", arrival.window && /after 10|late|01:00/i.test(arrival.window) ? "Late arrival flagged, no-show call suppressed" : undefined);
    add("PA-14", "Day-1 check-in message", addDays(A, 1, "10:00"), "WhatsApp");
  } else {
    const deadline = arrival.supplierDeadline ?? addDays(D, -30);
    add("PA-07", "Traveller documents request", addDays(deadline, -7, "10:00"), "WhatsApp secure link", open("DOCS") ? undefined : "Documents complete");
    add("PA-08", "Documents reminder", addDays(deadline, -3, "10:00"), "WhatsApp", open("DOCS") ? undefined : "Documents complete");
    add("PA-08", "Documents reminder and call", addDays(deadline, -1, "10:00"), "WhatsApp + AI call", open("DOCS") ? undefined : "Documents complete");
    add("PA-01", "Package welcome", addDays(D, -PA_RULES.welcomeDaysBefore, "10:00"), "WhatsApp");
    add("PA-10", "Package briefing call", addDays(D, -2, "11:00"), "AI call");
    add("PA-05", "Day before", addDays(D, -1, PA_RULES.dayBeforeTime), "WhatsApp");
    add("PA-11", "Flight check-in open", addDays(D, -1, "08:00"), "WhatsApp");
    if (arrival.flightArrival) {
      const pickup = fromMs(toMs(arrival.flightArrival) + PA_RULES.transferBufferMin * 60000);
      add("PA-12", "Driver details", fromMs(toMs(pickup) - PA_RULES.driverDetailsHours * 3600000), "WhatsApp");
    }
  }

  raw.sort((a, b) => toMs(a.at) - toMs(b.at));

  // Late booking: anything due before the booking was confirmed collapses into one message.
  const bookedMs = toMs(arrival.bookedAt);
  const before = raw.filter((e) => toMs(e.at) < bookedMs && !skipIfDone[`${e.id}@${e.at}`]);
  const plan: Touchpoint[] = [];
  if (before.length > 1) {
    plan.push({ id: "PA-01", name: "Combined welcome (booked inside the timeline)", at: fromMs(bookedMs + 5 * 60000), channel: "WhatsApp", status: "sent", note: `Covers ${before.map((b) => b.id).join(", ")}` });
  }
  for (const event of raw) {
    const ms = toMs(event.at);
    const dropped = before.length > 1 && before.includes(event);
    if (dropped) {
      continue;
    }
    const isCall = event.channel.includes("call");
    const hoursToArrival = (toMs(A) - ms) / 3600000;
    let status: TouchStatus = ms <= nowMs ? "sent" : "scheduled";
    let note = event.note;
    if (note) {
      status = "skipped";
    } else if (isCall && event.id === "PA-03" && hoursToArrival < PA_RULES.lateBookingCallMinHours) {
      status = "skipped";
      note = `Under ${PA_RULES.lateBookingCallMinHours} h to arrival, no call`;
    } else if (ms < bookedMs) {
      status = "skipped";
      note = "Before the booking was confirmed";
    }
    plan.push({ ...event, status, note });
  }
  return plan;
}

/* ---------- automated verification checks (BR-PA-040 to 049, 050) ---------- */

export type CheckOutcome = "pass" | "review" | "fail" | "skipped";

export interface CheckResult {
  id: string;
  name: string;
  outcome: CheckOutcome;
  detail: string;
}

export interface VerifyContext {
  bookingName: string;
  lastNight: string;
  allowedDocs: string[];
  minAge: number;
  faceEnabled: boolean;
  passport?: boolean;
}

export interface VerifyResult {
  checks: CheckResult[];
  decision: "verified" | "needs_review" | "failed";
}

const normalise = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Character-bigram Dice similarity of two normalised names, 0 to 1. */
export function nameSimilarity(a: string, b: string): number {
  const x = normalise(a);
  const y = normalise(b);
  if (x === y) {
    return 1;
  }
  const grams = (s: string) => {
    const out = new Map<string, number>();
    for (let i = 0; i < s.length - 1; i++) {
      const g = s.slice(i, i + 2);
      out.set(g, (out.get(g) ?? 0) + 1);
    }
    return out;
  };
  const gx = grams(x);
  const gy = grams(y);
  let common = 0;
  for (const [g, n] of gx) {
    common += Math.min(n, gy.get(g) ?? 0);
  }
  const total = [...gx.values()].reduce((s, n) => s + n, 0) + [...gy.values()].reduce((s, n) => s + n, 0);
  return total === 0 ? 0 : Math.round(((2 * common) / total) * 100) / 100;
}

function ageOn(dob: string, date: string): number {
  const b = new Date(toMs(dob));
  const d = new Date(toMs(date));
  let age = d.getUTCFullYear() - b.getUTCFullYear();
  if (d.getUTCMonth() < b.getUTCMonth() || (d.getUTCMonth() === b.getUTCMonth() && d.getUTCDate() < b.getUTCDate())) {
    age -= 1;
  }
  return age;
}

export function verifyGuest(guest: GuestRec, ctx: VerifyContext): VerifyResult | null {
  const doc = guest.doc;
  if (!doc) {
    return null;
  }
  const checks: CheckResult[] = [];
  const push = (id: string, name: string, outcome: CheckOutcome, detail: string) => checks.push({ id, name, outcome, detail });

  push(
    "BR-PA-040",
    "Image quality",
    doc.imageOk ? "pass" : "fail",
    doc.imageOk ? "Readable, no glare, all corners visible" : `Unreadable after ${doc.attempts} attempt${doc.attempts === 1 ? "" : "s"} of ${PA_RULES.maxAttempts}`,
  );
  push("BR-PA-041", "Data extraction", doc.imageOk ? "pass" : "fail", doc.imageOk ? "Fields read and check digits consistent" : "Nothing to read");

  const a = doc.authenticity;
  push("BR-PA-042", "Authenticity", a >= PA_RULES.authThreshold ? "pass" : a >= PA_RULES.authReviewFloor ? "review" : "fail", `Provider score ${a.toFixed(2)} (pass ≥ ${PA_RULES.authThreshold.toFixed(2)}, review ${PA_RULES.authReviewFloor.toFixed(2)}–${(PA_RULES.authThreshold - 0.01).toFixed(2)})`);

  if (doc.expiry) {
    const need = ctx.passport ? addMonths(ctx.lastNight, PA_RULES.passportValidityMonths) : ctx.lastNight;
    const ok = toMs(doc.expiry) >= toMs(need);
    push("BR-PA-043", "Expiry", ok ? "pass" : "fail", ok ? `Valid until ${fmtDate(doc.expiry)}` : `Expires ${fmtDate(doc.expiry)}, before ${fmtDate(need)}`);
  } else {
    push("BR-PA-043", "Expiry", "pass", "No expiry on this document");
  }

  const sim = nameSimilarity(doc.nameOnDoc, ctx.bookingName);
  push(
    "BR-PA-044",
    "Name match",
    sim === 1 ? "pass" : sim >= PA_RULES.nameThreshold ? "review" : "fail",
    sim === 1 ? "Exact after normalising" : `"${doc.nameOnDoc}" vs "${ctx.bookingName}": similarity ${sim.toFixed(2)}`,
  );

  const age = ageOn(doc.dob, ctx.lastNight);
  push("BR-PA-045", "Age", age >= ctx.minAge ? "pass" : "fail", `${age} on the last night, minimum ${ctx.minAge}`);

  const allowed = ctx.allowedDocs.includes(doc.type);
  push("BR-PA-046", "Nationality vs document", allowed ? "pass" : "fail", allowed ? `${doc.type} accepted for ${guest.nationality}` : `${doc.type} is not accepted for ${guest.nationality}`);

  if (ctx.faceEnabled && doc.faceConsent) {
    const f = doc.faceScore ?? 0;
    push("BR-PA-047", "Face match", f >= PA_RULES.faceThreshold ? "pass" : "review", `Liveness passed, similarity ${f.toFixed(2)}`);
  } else {
    push("BR-PA-047", "Face match", "skipped", ctx.faceEnabled ? "Guest did not opt in; verification continues without it" : "Switched off for this property");
  }

  push("BR-PA-048", "Duplicate use", doc.duplicateOf ? "review" : "pass", doc.duplicateOf ? `Same document used for ${doc.duplicateOf} on overlapping dates` : "Not used elsewhere on these dates");

  const decision = checks.some((c) => c.outcome === "fail") ? "failed" : checks.some((c) => c.outcome === "review") ? "needs_review" : "verified";
  return { checks, decision };
}

/** Message the guest is allowed to see after a decision (BR-PA-056): never the specific failure reason. */
export function guestResultMessage(state: VerifState): string {
  if (state === "verified" || state === "review_passed") {
    return "You're checked in online. Bring the same ID to show at the desk.";
  }
  if (state === "needs_review") {
    return "Thanks. We're reviewing your document and will confirm before you arrive.";
  }
  return "We couldn't complete verification online. No problem: the desk will help you when you arrive.";
}
