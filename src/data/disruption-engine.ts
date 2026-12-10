/**
 * Disruption & Rebooking rules engine (BRD: Disruption & Rebooking).
 * Pure functions: severity, retime classes, deadlines, rebooking cost cap, refunds, duty of care.
 */
import { fromMs, money, round2, toMs } from "./booking-engine";

export { DESK_NOW, fmtDate, money } from "./booking-engine";

export const DR_RULES = {
  retimeMinorMin: 60,
  retimeSignificantMin: 180,
  delayS1Min: 240,
  s1Hours: 24,
  s2Hours: 72,
  contactMin: { S1: 15, S2: 60, S3: 1440, S4: 1440 },
  replyMin: { S1: 30, S2: 360, S3: 2880, S4: 0 },
  massThreshold: 50,
  waveSize: 200,
  absorbCapPct: 30,
  hotelRadiusKm: 5,
  flightWindowH: 12,
  postponeMonths: 12,
  facilityPctPerDay: 5,
  refundInitiateDays: 1,
  refundCompleteDays: 14,
  voucherBonusPct: 110,
  strandedDelayH: 5,
  care: { hotelCap: 150, hotelRadiusKm: 15, mealCap: 20, mealWindowH: 4, transportCap: 50, reimburseDays: 7 },
  specialAssistanceMin: 15,
};

export type Severity = "S1" | "S2" | "S3" | "S4";

export const SEVERITY_INFO: Record<Severity, { meaning: string; contact: string; by: string }> = {
  S1: { meaning: "Travelling or starting within 24 h; stranded; safety; mass event", contact: "15 min", by: "AI call + WhatsApp; human for stranded or safety" },
  S2: { meaning: "Start within 72 h, or a significant change", contact: "1 h", by: "WhatsApp + AI call" },
  S3: { meaning: "Start later; options can wait for the guest", contact: "24 h", by: "WhatsApp, AI call if no reply in 24 h" },
  S4: { meaning: "Minor change, handled automatically", contact: "24 h (inform only)", by: "WhatsApp" },
};

/* ---------- scenario catalogue (section 4) ---------- */

export interface Scenario {
  id: string;
  name: string;
  group: string;
  detected: string;
  affects: string;
  options: string;
  severity: Severity;
  severityNote: string;
}

export const SCENARIOS: Scenario[] = [
  { id: "DS-01", group: "Air travel", name: "Flight cancelled by the airline", detected: "Core platform, supplier event", affects: "Flight; first hotel night; arrival transfer; day-1 activities", options: "Accept the airline's rebooked flight with adjustments; alternative flight; full refund", severity: "S2", severityNote: "S1 within 24 h" },
  { id: "DS-02", group: "Air travel", name: "Flight schedule change", detected: "Core platform, supplier event", affects: "Transfers, hotel arrival or departure nights", options: "Within tolerance: auto-adjust and inform. Significant: accept, alternative, or cancel free", severity: "S3", severityNote: "S4 if minor" },
  { id: "DS-03", group: "Air travel", name: "Flight delayed on the day", detected: "Flight status", affects: "Arrival transfer, late hotel arrival, same-day activity", options: "Re-time transfer, protect the hotel night, move the activity", severity: "S2", severityNote: "S1 over 4 h" },
  { id: "DS-04", group: "Air travel", name: "Missed connection", detected: "Flight status, traveller report", affects: "Onward flights, hotel night, transfers", options: "Airline rebooking and adjust components; overnight care if stranded", severity: "S1", severityNote: "" },
  { id: "DS-05", group: "Air travel", name: "Airport closure or air traffic disruption", detected: "Declared by operations; flight feeds", affects: "Many bookings", options: "Mass disruption mode; waiver; rebook or refund", severity: "S1", severityNote: "Mass" },
  { id: "DS-06", group: "Hotel", name: "Hotel overbooked (guest walked)", detected: "PMS forecast, front office", affects: "Stay nights", options: "Equal or better hotel nearby at the client's cost, transport, return when a room frees, goodwill", severity: "S2", severityNote: "S1 on arrival day" },
  { id: "DS-07", group: "Hotel", name: "Booked room type unavailable", detected: "PMS", affects: "Stay", options: "Free upgrade; or lower type with consent and the difference refunded", severity: "S3", severityNote: "" },
  { id: "DS-08", group: "Hotel", name: "Room out of order or included facility closed", detected: "PMS, staff", affects: "Stay or included services", options: "Room move; partial refund for the missing service; free cancellation if significant", severity: "S3", severityNote: "S2 if significant" },
  { id: "DS-09", group: "Hotel", name: "Property closure", detected: "Declared by operations", affects: "All stays in the date range", options: "Relocation to a sister or partner hotel, or full refund", severity: "S1", severityNote: "S2 if later" },
  { id: "DS-10", group: "Ground services", name: "Transfer cancelled or driver no-show", detected: "Supplier event, concierge", affects: "Transfer", options: "Alternative transfer or taxi at the client's cost", severity: "S1", severityNote: "On the day" },
  { id: "DS-11", group: "Ground services", name: "Activity cancelled by supplier", detected: "Supplier event", affects: "Activity", options: "Another date, a similar activity, or refund of that component", severity: "S3", severityNote: "S2 within 72 h" },
  { id: "DS-12", group: "Ground services", name: "Supplier failure", detected: "Declared by operations", affects: "All components from that supplier", options: "Replace at no extra cost, or refund those components", severity: "S2", severityNote: "" },
  { id: "DS-13", group: "Wider events", name: "Natural disaster, unrest, travel advisory", detected: "Declared by operations", affects: "Upcoming and in-destination bookings", options: "Waiver: free postpone or cancel; in destination: care, early return", severity: "S1", severityNote: "" },
  { id: "DS-14", group: "Wider events", name: "Travel ban, border closure, health restriction", detected: "Declared by operations", affects: "Affected nationalities or routes", options: "Free postpone or cancel; official sources", severity: "S1", severityNote: "S2 if later" },
  { id: "DS-15", group: "Wider events", name: "Local transport strike", detected: "Declared by operations", affects: "Transfers, activities", options: "Alternative transport; reschedule activities", severity: "S2", severityNote: "" },
  { id: "DS-16", group: "Wider events", name: "Guest's own travel disrupted outside our booking", detected: "Guest via concierge", affects: "Stay dates", options: "Normal policy, optional goodwill waiver up to a limit", severity: "S3", severityNote: "" },
];

export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id)!;

/* ---------- detection and severity (BR-DR-012, 013, 016) ---------- */

export type RetimeClass = "minor" | "moderate" | "significant";

export function classifyRetime(minutes: number, dayChange: boolean): RetimeClass {
  if (dayChange || minutes > DR_RULES.retimeSignificantMin) {
    return "significant";
  }
  return minutes <= DR_RULES.retimeMinorMin ? "minor" : "moderate";
}

export const RETIME_TEXT: Record<RetimeClass, string> = {
  minor: "Minor: auto-adjust knock-ons and inform (S4)",
  moderate: "Moderate: auto-adjust, inform, guest may change free on request",
  significant: "Significant: options sent to the guest",
};

const ORDER: Severity[] = ["S1", "S2", "S3", "S4"];

/** Starts from the scenario default and is raised (never lowered) by timing. */
export function caseSeverity(scenarioDefault: Severity, hoursToStart: number, opts: { delayMin?: number; stranded?: boolean } = {}): { severity: Severity; why: string } {
  let idx = ORDER.indexOf(scenarioDefault);
  let why = `Scenario default ${scenarioDefault}`;
  if (hoursToStart < DR_RULES.s1Hours) {
    if (idx > 0) {
      why += `; starts in ${Math.max(0, Math.round(hoursToStart))} h, under ${DR_RULES.s1Hours} h: raised to S1`;
    }
    idx = 0;
  } else if (hoursToStart < DR_RULES.s2Hours && idx > 1) {
    idx = 1;
    why += `; starts in ${Math.round(hoursToStart)} h, under ${DR_RULES.s2Hours} h: raised to S2`;
  }
  if (opts.delayMin !== undefined && opts.delayMin > DR_RULES.delayS1Min && idx > 0) {
    idx = 0;
    why += `; delay ${opts.delayMin} min over ${DR_RULES.delayS1Min}: raised to S1`;
  }
  if (opts.stranded && idx > 0) {
    idx = 0;
    why += "; stranded: S1";
  }
  return { severity: ORDER[idx], why };
}

export function addMin(at: string, minutes: number): string {
  return fromMs(toMs(at) + minutes * 60000);
}

export function contactDeadline(detected: string, severity: Severity): string {
  return addMin(detected, DR_RULES.contactMin[severity]);
}

export function replyDeadline(sent: string, severity: Severity): string | null {
  const m = DR_RULES.replyMin[severity];
  return m > 0 ? addMin(sent, m) : null;
}

export function isMass(affected: number): boolean {
  return affected > DR_RULES.massThreshold;
}

/* ---------- work order (BR-DR-017) ---------- */

export interface PriorityKey {
  inDestination: boolean;
  startsAt: string;
  vip: boolean;
  children: boolean;
  specialAssistance: boolean;
}

export function compareCases(a: PriorityKey & { severity: Severity }, b: PriorityKey & { severity: Severity }): number {
  const s = ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity);
  if (s !== 0) return s;
  if (a.inDestination !== b.inDestination) return a.inDestination ? -1 : 1;
  const t = toMs(a.startsAt) - toMs(b.startsAt);
  if (t !== 0) return t;
  const score = (k: PriorityKey) => (k.vip ? 4 : 0) + (k.children ? 2 : 0) + (k.specialAssistance ? 1 : 0);
  return score(b) - score(a);
}

/* ---------- rebooking cost (BR-DR-032, 034, 037) ---------- */

export interface CostCheck {
  diff: number;
  pct: number;
  withinCap: boolean;
  guestCost: number;
  clientCost: number;
  text: string;
}

export function costCheck(originalSell: number, alternativeSell: number, opts: { walk?: boolean } = {}): CostCheck {
  const diff = round2(alternativeSell - originalSell);
  const pct = originalSell > 0 ? Math.round((diff / originalSell) * 1000) / 10 : 0;
  if (diff <= 0) {
    return { diff, pct, withinCap: true, guestCost: 0, clientCost: 0, text: diff < 0 ? "Cheaper: no cost to anyone" : "Same price: no cost" };
  }
  const withinCap = opts.walk || pct <= DR_RULES.absorbCapPct;
  return {
    diff,
    pct,
    withinCap,
    guestCost: 0,
    clientCost: diff,
    text: opts.walk ? `Walk: client pays the difference, no cap (BR-DR-041)` : withinCap ? `+${pct}%: within the ${DR_RULES.absorbCapPct}% cap, absorbed by the client` : `+${pct}%: above the ${DR_RULES.absorbCapPct}% cap, disruption manager approval before it is offered (SA-05)`,
  };
}

/* ---------- refunds (section 8) ---------- */

export interface PackageNet {
  currency: string;
  components: { id: string; label: string; net: number; units?: number }[];
  margin: number;
}

export function marginShare(pkg: PackageNet): number {
  const nets = pkg.components.reduce((s, c) => s + c.net, 0);
  return nets > 0 ? pkg.margin / nets : 0;
}

export function packageTotal(pkg: PackageNet): number {
  return round2(pkg.components.reduce((s, c) => s + c.net, 0) + pkg.margin);
}

/** Sell value of a component: net cost plus its pro-rata share of the margin (BR-DR-052). */
export function sellValue(pkg: PackageNet, net: number): number {
  return round2(net * (1 + marginShare(pkg)));
}

export interface RefundCalc {
  label: string;
  lines: { text: string; amount: number }[];
  refund: number;
  voucher: number;
  recovery: number;
  rules: string;
}

export function refundFor(pkg: PackageNet, situation: string): RefundCalc {
  const share = marginShare(pkg);
  const sharePct = (share * 100).toFixed(3);
  const hotel = pkg.components.find((c) => c.id === "hotel")!;
  const nightNet = hotel.net / (hotel.units ?? 1);
  const night = sellValue(pkg, nightNet);
  const activity = pkg.components.find((c) => c.id === "activities")!;
  const total = packageTotal(pkg);
  const voucher = (amount: number) => round2((amount * DR_RULES.voucherBonusPct) / 100);
  switch (situation) {
    case "whole":
      return { label: "Outbound flight cancelled, no flight for 3 days, traveller ends the package", lines: [{ text: "Whole package, nothing used", amount: total }], refund: total, voucher: voucher(total), recovery: pkg.components.reduce((s, c) => s + c.net, 0), rules: "BR-DR-050, 051" };
    case "night":
      return { label: "Flight cancelled, airline rebooks next day, first hotel night unused", lines: [{ text: `1 night: ${nightNet} net × (1 + ${sharePct}% margin share)`, amount: night }], refund: night, voucher: voucher(night), recovery: nightNet, rules: "BR-DR-052" };
    case "transfer":
      return { label: "Arrival transfer cancelled by supplier; operations arrange a taxi at no cost", lines: [{ text: "Transfer replaced by a free taxi: service delivered", amount: 0 }], refund: 0, voucher: 0, recovery: 50, rules: "BR-DR-040" };
    case "pool": {
      const amount = round2(((DR_RULES.facilityPctPerDay / 100) * night) * 2);
      return { label: "Included pool closed 2 of 4 days", lines: [{ text: `${DR_RULES.facilityPctPerDay}% × ${night} night sell value × 2 days`, amount }], refund: amount, voucher: voucher(amount), recovery: 0, rules: "BR-DR-054" };
    }
    case "activity":
    default: {
      const amount = sellValue(pkg, activity.net);
      return { label: "Activity cancelled by supplier, traveller declines another date", lines: [{ text: `${activity.net} net × (1 + ${sharePct}% margin share)`, amount }], refund: amount, voucher: voucher(amount), recovery: activity.net, rules: "BR-DR-052, 057" };
    }
  }
}

/* ---------- duty of care (section 9) ---------- */

export function isStranded(delayMin: number, noOnwardOrBed: boolean): boolean {
  return noOnwardOrBed || delayMin > DR_RULES.strandedDelayH * 60;
}

export interface CareItem {
  type: "hotel" | "meal" | "transport";
  text: string;
  amount: number;
  cap: number;
  mode: "arranged" | "reimburse";
}

export function careCheck(item: CareItem, currency = "EUR"): { paid: number; needsApproval: number; text: string } {
  const paid = Math.min(item.amount, item.cap);
  const over = round2(item.amount - paid);
  return { paid, needsApproval: over, text: over > 0 ? `Capped at ${money(item.cap, currency)}; ${money(over, currency)} above the cap needs disruption manager approval` : `Within the ${money(item.cap, currency)} cap` };
}

export function mealCap(travellers: number, windows: number): number {
  return travellers * windows * DR_RULES.care.mealCap;
}
