/**
 * Booking Management rules engine: pricing, payment schedule, change and cancellation quotes,
 * the message timeline, and the concierge-outreach trigger checks. Pure functions only, so the
 * AI agent, WhatsApp flow and staff console all get the same answer (BR-BK-026, BR-BK-107).
 *
 * Times are property-local ("YYYY-MM-DDTHH:mm") and compared as wall-clock values. Every figure
 * in the worked examples of the Booking BRD (sections 6–9) reproduces from these functions.
 */

export type BookingState =
  | "quoted"
  | "held"
  | "pending_payment"
  | "on_request"
  | "confirmed"
  | "in_stay"
  | "completed"
  | "cancelled"
  | "partially_cancelled"
  | "no_show"
  | "expired";

export type BookingChannel = "VOICE" | "WHATSAPP" | "CONSOLE" | "CONCIERGE";

export interface Night {
  date: string;
  amount: number;
}

export type StayPolicy =
  | { kind: "flexible"; freeDays: number; cutoff: string }
  | { kind: "nonref" };

export interface StayItem {
  property: string;
  city: string;
  roomType: string;
  ratePlan: string;
  mealPlan: string;
  policy: StayPolicy;
  nights: Night[];
  adults: number;
  childAges: number[];
  /** Extra charge per child per night (child band 6–11). */
  childPerNight: number;
  taxName: string;
  taxPct: number;
}

export type ComponentType = "flight" | "hotel" | "transfer" | "activity" | "insurance";

export type ComponentPolicy =
  | { kind: "nonref"; label: string }
  | { kind: "free_until_hours"; hours: number }
  | { kind: "free_until_days"; days: number };

export interface PackageComponent {
  id: string;
  type: ComponentType;
  label: string;
  supplier: string;
  at: string;
  net: number;
  confirmation: "instant" | "on_request";
  status: "confirmed" | "awaiting_supplier" | "declined" | "cancelled";
  policy: ComponentPolicy;
}

export interface PackageSpec {
  name: string;
  departure: string;
  returnAt: string;
  travellers: string;
  margin: number;
  components: PackageComponent[];
}

export type PaymentType = "deposit" | "balance" | "full" | "fee" | "refund";

export interface Payment {
  type: PaymentType;
  amount: number;
  status: "paid" | "link_sent" | "due" | "overdue" | "refunded";
  at?: string;
  due?: string;
  ref?: string;
}

export interface BookingVersion {
  version: number;
  at: string;
  change: string;
  difference: number;
  actor: string;
  channel: string;
}

export type ChangeOption =
  | { id: string; label: string; kind: "extend"; night: Night }
  | { id: string; label: string; kind: "shorten" }
  | { id: string; label: string; kind: "package"; lines: { label: string; amount: number }[] };

export interface Booking {
  ref: string;
  title: string;
  state: BookingState;
  channel: BookingChannel;
  leadGuest: string;
  phone: string;
  language: string;
  party: string;
  currency: string;
  /** Shown to the guest in their own currency at the FX rate locked at quote (BR-BK-023). */
  display?: { currency: string; rate: number };
  bookedAt: string;
  start: string;
  end: string;
  stay?: StayItem;
  pkg?: PackageSpec;
  payments: Payment[];
  versions: BookingVersion[];
  holdExpires?: string;
  confirmedAt?: string;
  cancelledAt?: string;
  refundAt?: string;
  marketingConsent: boolean;
  changeOptions: ChangeOption[];
  note?: string;
}

/** The desk's clock: the same day the rest of the suite's book is narrated from. */
export const DESK_NOW = "2026-10-08T10:00";

export const RULES = {
  holdMinutes: { VOICE: 30, WHATSAPP: 30, CONSOLE: 1440, CONCIERGE: 30 },
  depositPct: { stay: 30, package: 25 },
  balanceDaysBefore: { stay: 14, package: 30 },
  balanceGraceDays: 2,
  voucherBonusPct: 110,
  modifyAutoMaxIncreasePct: 50,
  modifyAutoMaxChanges: 5,
  packageTiers: [
    { minDays: 60, pct: 10 },
    { minDays: 30, pct: 25 },
    { minDays: 15, pct: 50 },
    { minDays: 0, pct: 100 },
  ],
  quietHours: "21:00–08:00",
  concierge: { minHoursBefore: 48, maxDaysBefore: 60, firstAttemptHours: 24, voiceAttempts: 3, voiceAttemptDays: 2, nearbyKm: 150 },
} as const;

/* ---------- time and money helpers ---------- */

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function toMs(value: string): number {
  const [datePart, timePart = "00:00"] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  return Date.UTC(year, month - 1, day, hour, minute);
}

export function fromMs(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function addDays(value: string, days: number, time?: string): string {
  const shifted = fromMs(toMs(value) + days * DAY);
  return time ? `${shifted.slice(0, 10)}T${time}` : shifted;
}

export function fmtDate(value: string, withTime = false): string {
  const d = new Date(toMs(value));
  const base = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  const yearSuffix = d.getUTCFullYear() !== 2026 ? ` ${d.getUTCFullYear()}` : "";
  if (!withTime) {
    return base + yearSuffix;
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${base}${yearSuffix}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function money(amount: number, currency: string): string {
  const locale = currency === "INR" ? "en-IN" : "en-GB";
  const whole = Number.isInteger(round2(amount));
  const text = Math.abs(amount).toLocaleString(locale, {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${amount < 0 ? "−" : ""}${currency} ${text}`;
}

/* ---------- pricing (BR-BK-020, 022, 024) ---------- */

export interface PriceLine {
  label: string;
  amount: number;
  muted?: boolean;
}

export interface Totals {
  lines: PriceLine[];
  subtotal: number;
  tax: number;
  total: number;
}

function stayTotals(stay: StayItem): Totals {
  const kids = stay.childAges.filter((age) => age >= 6 && age <= 11).length;
  const roomNights = stay.nights.reduce((sum, night) => sum + night.amount, 0);
  const childTotal = stay.childPerNight * kids * stay.nights.length;
  const subtotal = roomNights + childTotal;
  const tax = round2((subtotal * stay.taxPct) / 100);
  const lines: PriceLine[] = stay.nights.map((night) => ({ label: `Night of ${fmtDate(night.date)}`, amount: night.amount }));
  if (childTotal > 0) {
    lines.push({ label: `Child (age ${stay.childAges.join(", ")}) × ${stay.nights.length} nights`, amount: childTotal });
  }
  lines.push({ label: `${stay.taxName} ${stay.taxPct}%`, amount: tax });
  return { lines, subtotal, tax, total: round2(subtotal + tax) };
}

function packageTotals(pkg: PackageSpec): Totals {
  const live = pkg.components.filter((component) => component.status !== "cancelled");
  const net = live.reduce((sum, component) => sum + component.net, 0);
  const lines: PriceLine[] = live.map((component) => ({ label: component.label, amount: component.net }));
  lines.push({ label: "Package margin and service", amount: pkg.margin });
  return { lines, subtotal: net, tax: 0, total: round2(net + pkg.margin) };
}

export function totalsOf(booking: Booking): Totals {
  if (booking.stay) {
    return stayTotals(booking.stay);
  }
  if (booking.pkg) {
    return packageTotals(booking.pkg);
  }
  return { lines: [], subtotal: 0, tax: 0, total: 0 };
}

export function displayTotal(booking: Booking): string | null {
  if (!booking.display) {
    return null;
  }
  return `about ${money(Math.round(totalsOf(booking).total / booking.display.rate), booking.display.currency)} at a locked ${booking.display.rate.toFixed(2)}`;
}

/* ---------- payment schedule (BR-BK-040 to 047) ---------- */

export interface Schedule {
  depositPct: number;
  deposit: number;
  balance: number;
  balanceDue: string;
  fullAtBooking: boolean;
  note: string;
}

export function scheduleOf(booking: Booking): Schedule {
  const product = booking.stay ? "stay" : "package";
  const total = totalsOf(booking).total;
  const depositPct = RULES.depositPct[product];
  const balanceDue = addDays(booking.start.slice(0, 10), -RULES.balanceDaysBefore[product], "10:00");
  if (booking.stay?.policy.kind === "nonref") {
    return { depositPct: 100, deposit: total, balance: 0, balanceDue, fullAtBooking: true, note: "Non-refundable rate: full prepayment (BR-BK-040)." };
  }
  if (toMs(booking.bookedAt) >= toMs(balanceDue)) {
    return { depositPct: 100, deposit: total, balance: 0, balanceDue, fullAtBooking: true, note: "Booked inside the balance window, so the full amount was due at booking (BR-BK-043)." };
  }
  let deposit = round2((total * depositPct) / 100);
  let note = `${depositPct}% deposit at booking; balance ${RULES.balanceDaysBefore[product]} days before ${product === "stay" ? "arrival" : "departure"} (BR-BK-041).`;
  if (booking.pkg) {
    const upfront = booking.pkg.components.filter((c) => c.type === "flight" && c.status !== "cancelled").reduce((sum, c) => sum + c.net, 0);
    if (upfront > deposit) {
      deposit = upfront;
      note = `Deposit raised to the flights' cost: airlines are paid in full at ticketing (BR-BK-042).`;
    }
  }
  return { depositPct, deposit, balance: round2(total - deposit), balanceDue, fullAtBooking: false, note };
}

export function paidOf(booking: Booking): number {
  return round2(
    booking.payments.reduce((sum, payment) => {
      if (payment.status !== "paid") {
        return sum;
      }
      return payment.type === "refund" ? sum - payment.amount : sum + payment.amount;
    }, 0),
  );
}

/* ---------- cancellation (section 9) ---------- */

export interface CancelLine {
  item: string;
  tier: string;
  penalty: number;
}

export interface CancelQuote {
  asOf: string;
  lines: CancelLine[];
  paid: number;
  penalty: number;
  refund: number;
  /** Penalty above what has been paid, still owed under the policy. */
  owed: number;
  voucher: number;
  freeUntil: string | null;
  summary: string;
  rules: string[];
}

function stayFirstNight(stay: StayItem): number {
  const kids = stay.childAges.filter((age) => age >= 6 && age <= 11).length;
  return round2((stay.nights[0].amount + stay.childPerNight * kids) * (1 + stay.taxPct / 100));
}

export function stayFreeUntil(booking: Booking): string | null {
  const stay = booking.stay;
  if (!stay || stay.policy.kind !== "flexible") {
    return null;
  }
  return addDays(booking.start.slice(0, 10), -stay.policy.freeDays, stay.policy.cutoff);
}

function componentPenalty(component: PackageComponent, asOf: string): { penalty: number; tier: string } {
  const hoursBefore = (toMs(component.at) - toMs(asOf)) / (60 * MINUTE);
  const policy = component.policy;
  if (policy.kind === "nonref") {
    return { penalty: component.net, tier: policy.label };
  }
  const freeHours = policy.kind === "free_until_hours" ? policy.hours : policy.days * 24;
  const label = policy.kind === "free_until_hours" ? `free until ${policy.hours} h before` : `free until ${policy.days} days before`;
  return hoursBefore >= freeHours ? { penalty: 0, tier: label } : { penalty: component.net, tier: `inside ${label.replace("free until ", "")}: 100%` };
}

export function cancelQuote(booking: Booking, asOf: string, noShow = false): CancelQuote {
  const paid = paidOf(booking);
  const total = totalsOf(booking).total;
  const finish = (lines: CancelLine[], penalty: number, freeUntil: string | null, summary: string, rules: string[]): CancelQuote => {
    const capped = Math.min(round2(penalty), total);
    const refund = Math.max(0, round2(paid - capped));
    return { asOf, lines, paid, penalty: capped, refund, owed: Math.max(0, round2(capped - paid)), voucher: round2((refund * RULES.voucherBonusPct) / 100), freeUntil, summary, rules };
  };

  if (booking.stay) {
    const stay = booking.stay;
    const freeUntil = stayFreeUntil(booking);
    const firstNight = stayFirstNight(stay);
    if (noShow) {
      return finish([{ item: stay.roomType, tier: "No-show: first night; nights 2+ released", penalty: firstNight }], firstNight, freeUntil, "Guest not arrived by 06:00 the day after arrival: first night charged, the rest refunded.", ["BR-BK-082"]);
    }
    if (stay.policy.kind === "nonref") {
      return finish([{ item: stay.roomType, tier: "Non-refundable: 100% from booking", penalty: total }], total, null, "Non-refundable rate: nothing is refunded. A goodwill exception goes to staff.", ["BR-BK-080", "BR-BK-091"]);
    }
    if (freeUntil && toMs(asOf) < toMs(freeUntil)) {
      return finish([{ item: stay.roomType, tier: `Before ${fmtDate(freeUntil, true)}: free`, penalty: 0 }], 0, freeUntil, "Inside the free-cancellation window: everything paid comes back.", ["BR-BK-080", "BR-BK-084"]);
    }
    return finish([{ item: stay.roomType, tier: "After the free deadline: first night incl. tax", penalty: firstNight }], firstNight, freeUntil, "Past the free deadline: the first night is charged, including tax.", ["BR-BK-080", "BR-BK-089"]);
  }

  if (booking.pkg) {
    const pkg = booking.pkg;
    const daysBefore = Math.floor((toMs(pkg.departure) - toMs(asOf)) / DAY);
    const tier = RULES.packageTiers.find((t) => daysBefore >= t.minDays) ?? RULES.packageTiers[RULES.packageTiers.length - 1];
    const tierPenalty = round2((total * tier.pct) / 100);
    const live = pkg.components.filter((c) => c.status !== "cancelled");
    const componentLines = live.map((component) => {
      const { penalty, tier: label } = componentPenalty(component, asOf);
      return { item: component.label, tier: label, penalty };
    });
    const componentSum = round2(componentLines.reduce((sum, line) => sum + line.penalty, 0));
    const useTier = tierPenalty >= componentSum;
    const lines: CancelLine[] = [
      { item: "(a) Package tier on the total", tier: `${daysBefore} days before departure: ${tier.pct}%`, penalty: tierPenalty },
      ...componentLines.map((line) => ({ ...line, item: `(b) ${line.item}` })),
    ];
    const summary = `Penalty is the higher of (a) ${money(tierPenalty, booking.currency)} and (b) the suppliers' ${money(componentSum, booking.currency)}: ${useTier ? "the package tier applies" : "the supplier penalties apply"}.`;
    return finish(lines, Math.max(tierPenalty, componentSum), null, summary, ["BR-BK-081", "BR-BK-084"]);
  }

  return finish([], 0, null, "Nothing to cancel.", []);
}

/* ---------- modification (section 8) ---------- */

export interface ChangeQuote {
  title: string;
  lines: PriceLine[];
  difference: number;
  newTotal: number;
  collect: string;
  staffReason: string | null;
  notes: string[];
}

export function changeQuote(booking: Booking, option: ChangeOption, asOf: string): ChangeQuote {
  const before = totalsOf(booking).total;
  const fullyPaid = paidOf(booking) >= before;
  const sameDay = asOf.slice(0, 10) === booking.start.slice(0, 10);
  const tooMany = booking.versions.length > RULES.modifyAutoMaxChanges;

  const staffCheck = (difference: number): string | null => {
    if (sameDay) {
      return "Arrival-day change: goes to staff (BR-BK-067).";
    }
    if (tooMany) {
      return `More than ${RULES.modifyAutoMaxChanges} changes already: goes to staff (BR-BK-067).`;
    }
    if (difference > (before * RULES.modifyAutoMaxIncreasePct) / 100) {
      return `Price rises more than ${RULES.modifyAutoMaxIncreasePct}%: goes to staff (BR-BK-067).`;
    }
    return null;
  };
  const collectText = (difference: number) => {
    if (difference > 0) {
      return fullyPaid ? "Collected now by a WhatsApp payment link (booking is fully paid)." : "Added to the balance, due on the balance date.";
    }
    if (difference < 0) {
      return "Refunded to the original payment method, or kept as credit.";
    }
    return "Nothing to collect or refund.";
  };

  if (option.kind === "extend" && booking.stay) {
    const stay = booking.stay;
    const kids = stay.childAges.filter((age) => age >= 6 && age <= 11).length;
    const added = option.night.amount + stay.childPerNight * kids;
    const tax = round2((added * stay.taxPct) / 100);
    const difference = round2(added + tax);
    return {
      title: option.label,
      lines: [
        { label: `Night of ${fmtDate(option.night.date)} at today's rate`, amount: option.night.amount },
        ...(kids ? [{ label: "Child, 1 night", amount: stay.childPerNight * kids }] : []),
        { label: `${stay.taxName} ${stay.taxPct}%`, amount: tax },
        { label: "Modification fee (hotel)", amount: 0, muted: true },
      ],
      difference,
      newTotal: round2(before + difference),
      collect: collectText(difference),
      staffReason: staffCheck(difference),
      notes: ["Only the added night is priced at current rates; the booked nights keep their price (BR-BK-060)."],
    };
  }

  if (option.kind === "shorten" && booking.stay) {
    const stay = booking.stay;
    const last = stay.nights[stay.nights.length - 1];
    const kids = stay.childAges.filter((age) => age >= 6 && age <= 11).length;
    const removed = round2((last.amount + stay.childPerNight * kids) * (1 + stay.taxPct / 100));
    const freeUntil = stayFreeUntil(booking);
    const insideFree = freeUntil !== null && toMs(asOf) < toMs(freeUntil);
    const difference = insideFree ? -removed : 0;
    return {
      title: option.label,
      lines: [
        { label: `Night of ${fmtDate(last.date)} removed (incl. tax)`, amount: -removed },
        ...(insideFree ? [] : [{ label: "Charged as a cancellation: past the free deadline", amount: removed }]),
      ],
      difference,
      newTotal: round2(before + difference),
      collect: collectText(difference),
      staffReason: staffCheck(difference),
      notes: insideFree
        ? ["Before the free-cancellation deadline, so the removed night is refunded."]
        : [`Past ${freeUntil ? fmtDate(freeUntil, true) : "the deadline"}: the removed night is charged, so there is no reduction (BR-BK-062). The guest hears this before agreeing.`],
    };
  }

  if (option.kind === "package") {
    const difference = round2(option.lines.reduce((sum, line) => sum + line.amount, 0));
    return {
      title: option.label,
      lines: option.lines,
      difference,
      newTotal: round2(before + difference),
      collect: collectText(difference),
      staffReason: staffCheck(difference),
      notes: ["Every date-dependent component is re-quoted together; the guest sees one combined difference (BR-BK-065). Supplier fees pass through at cost (BR-BK-064)."],
    };
  }

  return { title: option.label, lines: [], difference: 0, newTotal: before, collect: "Not available for this booking.", staffReason: null, notes: [] };
}

/* ---------- communications timeline (section 10.1) ---------- */

export type CommStatus = "sent" | "scheduled" | "skipped" | "stopped";

export interface CommEvent {
  id: string;
  name: string;
  at: string;
  channel: string;
  status: CommStatus;
  note?: string;
}

export function commsPlan(booking: Booking, now: string = DESK_NOW): CommEvent[] {
  const events: Omit<CommEvent, "status">[] = [];
  const add = (id: string, name: string, at: string, channel: string, note?: string) => events.push({ id, name, at, channel, note });
  const isStay = Boolean(booking.stay);
  const schedule = scheduleOf(booking);
  const balancePayment = booking.payments.find((p) => p.type === "balance");
  const balancePaidAt = balancePayment?.status === "paid" ? balancePayment.at : undefined;

  add("G-01", "Hold and payment link", booking.bookedAt, "WhatsApp + email");
  if (booking.state === "held" && booking.holdExpires) {
    add("G-02", "Hold expiring", fromMs(toMs(booking.holdExpires) - 10 * MINUTE), "WhatsApp", "10 minutes before the hold ends");
  }
  if (booking.state === "expired" && booking.holdExpires) {
    if (booking.marketingConsent) {
      add("G-18", "Expired hold follow-up", addDays(booking.holdExpires, 1, "11:00"), "WhatsApp", "Marketing consent given");
    }
    return finalize(events, booking, now);
  }
  const depositPaid = booking.payments.find((p) => (p.type === "deposit" || p.type === "full") && p.status === "paid");
  if (booking.pkg?.components.some((c) => c.confirmation === "on_request") && depositPaid?.at) {
    add("G-03", "Booking received (items on request)", depositPaid.at, "WhatsApp + email");
  }
  if (booking.confirmedAt) {
    add("G-04", "Booking confirmed + voucher", booking.confirmedAt, "WhatsApp + email");
  }
  if (!schedule.fullAtBooking && schedule.balance > 0) {
    const due = schedule.balanceDue;
    const reminders: [string, string, string, string][] = [
      ["G-06", "Balance reminder (B − 7)", addDays(due, -7, "10:00"), "WhatsApp"],
      ["G-06", "Balance reminder (B − 2)", addDays(due, -2, "10:00"), "WhatsApp + AI call"],
      ["G-06", "Balance due today", due, "WhatsApp"],
      ["G-07", "Unpaid balance: cancellation warning", addDays(due, 1, "10:00"), "WhatsApp + AI call"],
      ["G-07", "Unpaid balance: cancellation notice", addDays(due, RULES.balanceGraceDays, "10:00"), "WhatsApp + email"],
    ];
    for (const [id, name, at, channel] of reminders) {
      if (balancePaidAt && toMs(at) > toMs(balancePaidAt)) {
        events.push({ id, name, at, channel, note: `Skipped: balance paid ${fmtDate(balancePaidAt)}`, skip: true } as Omit<CommEvent, "status"> & { skip: boolean });
      } else {
        add(id, name, at, channel);
      }
    }
  }
  if (booking.pkg) {
    const docsDeadline = addDays(booking.pkg.departure, -30, "18:00");
    add("G-08", "Traveller documents request", addDays(docsDeadline, -7, "10:00"), "WhatsApp secure form");
    add("G-08", "Documents reminder", addDays(docsDeadline, -3, "10:00"), "WhatsApp secure form");
  }
  add("G-09", isStay ? "Pre-arrival message" : "Travel briefing call", addDays(booking.start, -3, "10:00"), isStay ? "WhatsApp" : "AI call + WhatsApp");
  add("G-10", "Day before", addDays(booking.start, -1, "18:00"), "WhatsApp");
  if (isStay) {
    add("G-15", "Arrival check", addDays(booking.start, 0, "20:00"), "AI call", "Only if not checked in and no late-arrival note");
  }
  add("G-16", "Feedback (1–5)", addDays(booking.end, 1, "11:00"), "WhatsApp");
  if (booking.cancelledAt) {
    add("G-12", "Cancellation confirmed", booking.cancelledAt, "WhatsApp + email");
  }
  if (booking.refundAt) {
    add("G-13", "Refund processed", booking.refundAt, "WhatsApp");
  }
  return finalize(events, booking, now);
}

function finalize(events: (Omit<CommEvent, "status"> & { skip?: boolean })[], booking: Booking, now: string): CommEvent[] {
  const stopAfter = booking.cancelledAt ?? null;
  return events
    .map((event) => {
      let status: CommStatus = toMs(event.at) <= toMs(now) ? "sent" : "scheduled";
      if (event.skip) {
        status = "skipped";
      } else if (stopAfter && toMs(event.at) > toMs(stopAfter) && !["G-12", "G-13"].includes(event.id)) {
        status = "stopped";
      }
      const { skip: _skip, ...rest } = event;
      return { ...rest, status, note: status === "stopped" ? "Stopped: booking cancelled" : event.note };
    })
    .sort((a, b) => toMs(a.at) - toMs(b.at));
}

/* ---------- concierge outreach triggers (section 5.1, BR-BK-110 to 123) ---------- */

export interface TripSegment {
  from: string;
  to: string;
  toAirport: string;
  departure: string;
  arrival: string;
}

export interface OutreachTrigger {
  contactId: string;
  bookingId: string;
  name: string;
  phone: string;
  language: string;
  receivedAt: string;
  consent: { whatsapp: boolean; marketingCalls: boolean };
  dncListed: boolean;
  languageSupported: boolean;
  alreadyContacted: boolean;
  duplicateOf?: string;
  destinationCovered: boolean;
  passengers: number;
  segments: TripSegment[];
}

export interface TriggerCheck {
  rule: string;
  label: string;
  pass: boolean;
  detail: string;
}

export interface TriggerDecision {
  accepted: boolean;
  reason: "ACCEPTED" | "NOT_ELIGIBLE" | "DUPLICATE" | "NO_CONSENT" | "DNC_BLOCKED";
  checks: TriggerCheck[];
  channel: "VOICE" | "WHATSAPP" | "EMAIL" | "SMS" | null;
  channelReason: string;
  firstAttemptAt: string | null;
}

export function evaluateTrigger(trigger: OutreachTrigger): TriggerDecision {
  const first = trigger.segments[0];
  const hoursAhead = (toMs(first.departure) - toMs(trigger.receivedAt)) / (60 * MINUTE);
  const { minHoursBefore, maxDaysBefore } = RULES.concierge;
  const inWindow = hoursAhead >= minHoursBefore && hoursAhead <= maxDaysBefore * 24;
  const checks: TriggerCheck[] = [
    {
      rule: "BR-BK-110",
      label: "New trigger for this trip",
      pass: !trigger.duplicateOf,
      detail: trigger.duplicateOf ? `Same booking and campaign as ${trigger.duplicateOf}` : "Idempotent on booking id + campaign",
    },
    {
      rule: "BR-BK-111",
      label: `First leg ${minHoursBefore} h to ${maxDaysBefore} days away`,
      pass: inWindow,
      detail: `Departs in ${hoursAhead >= 48 ? `${Math.floor(hoursAhead / 24)} days` : `${Math.round(hoursAhead)} hours`}`,
    },
    { rule: "BR-BK-111", label: "Not already contacted for this trip", pass: !trigger.alreadyContacted, detail: trigger.alreadyContacted ? "Contacted on an earlier trigger" : "No earlier contact" },
    { rule: "BR-BK-116", label: "Destination in the offer catalogue", pass: trigger.destinationCovered, detail: `${first.to} (${first.toAirport})` },
    {
      rule: "BR-BK-112",
      label: "Consent and do-not-call registry",
      pass: trigger.consent.whatsapp || (trigger.consent.marketingCalls && !trigger.dncListed),
      detail: trigger.dncListed
        ? `On a do-not-call registry${trigger.consent.whatsapp ? "; WhatsApp consent given, so messaging only" : ", and no WhatsApp consent"}`
        : `Calls ${trigger.consent.marketingCalls ? "consented" : "not consented"} · WhatsApp ${trigger.consent.whatsapp ? "consented" : "not consented"}`,
    },
  ];

  let reason: TriggerDecision["reason"] = "ACCEPTED";
  if (trigger.duplicateOf) {
    reason = "DUPLICATE";
  } else if (!inWindow || trigger.alreadyContacted || !trigger.destinationCovered) {
    reason = "NOT_ELIGIBLE";
  } else if (trigger.dncListed && !trigger.consent.whatsapp) {
    reason = "DNC_BLOCKED";
  } else if (!trigger.consent.whatsapp && !trigger.consent.marketingCalls) {
    reason = "NO_CONSENT";
  }
  if (reason !== "ACCEPTED") {
    return { accepted: false, reason, checks, channel: null, channelReason: "Rejected: no outreach", firstAttemptAt: null };
  }

  const voiceOk = trigger.consent.marketingCalls && !trigger.dncListed && trigger.languageSupported && hoursAhead >= 72;
  let channel: TriggerDecision["channel"];
  let channelReason: string;
  if (voiceOk) {
    channel = "VOICE";
    channelReason = `Voice: number reachable, ${trigger.language} supported, call consent given, trip ${Math.floor(hoursAhead / 24)} days away`;
  } else if (trigger.consent.whatsapp) {
    channel = "WHATSAPP";
    channelReason = trigger.dncListed
      ? "WhatsApp: number is on a do-not-call registry, so no call"
      : !trigger.languageSupported
        ? `WhatsApp: ${trigger.language} isn't a supported voice language`
        : !trigger.consent.marketingCalls
          ? "WhatsApp: no calling consent"
          : "WhatsApp: trip too close for a call";
  } else {
    channel = "EMAIL";
    channelReason = "Email: no WhatsApp opt-in";
  }

  const received = trigger.receivedAt;
  const hour = Number(received.slice(11, 13));
  const firstAttemptAt = hour >= 9 && hour < 20 ? fromMs(toMs(received) + 15 * MINUTE) : addDays(received, hour >= 20 ? 1 : 0, "10:00");
  return { accepted: true, reason, checks, channel, channelReason, firstAttemptAt };
}

export const STATE_LABELS: Record<BookingState, string> = {
  quoted: "Quoted",
  held: "Held",
  pending_payment: "Pending payment",
  on_request: "On request",
  confirmed: "Confirmed",
  in_stay: "In stay",
  completed: "Completed",
  cancelled: "Cancelled",
  partially_cancelled: "Partly cancelled",
  no_show: "No-show",
  expired: "Expired",
};

export const CHANNEL_LABELS: Record<BookingChannel, string> = {
  VOICE: "AI voice agent",
  WHATSAPP: "WhatsApp",
  CONSOLE: "Staff console",
  CONCIERGE: "Concierge outreach",
};
