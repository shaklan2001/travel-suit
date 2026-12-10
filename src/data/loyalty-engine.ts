/**
 * Loyalty & Re-engagement rules engine (BRD: Loyalty & Re-engagement).
 * Pure functions: lifecycle, RFM, earn/burn/expire, triggers, suppression.
 */
import { addDays, round2, toMs } from "./booking-engine";

export { DESK_NOW, fmtDate, money } from "./booking-engine";

export const LR_RULES = {
  loyaltyEnabled: true,
  reengageEnabled: true,
  repeatStays: 2,
  loyalStays: 4,
  lookbackMonths: 24,
  lapsedMonths: 18,
  churnedMonths: 36,
  atRiskFactor: 1.5,
  minGapMonths: 3,
  singleStayGapMonths: 12,
  valueTop: 13,
  valueHigh: 10,
  valueMedium: 7,
  earnRoomPer100: 5,
  earnExtrasPer100: 5,
  earnPackagesPer100: 3,
  tierBonus: { Member: 0, Silver: 25, Gold: 50, Platinum: 100 } as Record<Tier, number>,
  tierNights: { Member: 0, Silver: 5, Gold: 20, Platinum: 50 } as Record<Tier, number>,
  silverStays: 2,
  retroDays: 30,
  burnMinPoints: 1000,
  burnMaxPct: 50,
  pointsExpiryMonths: 24,
  softLanding: true,
  referralPoints: 1000,
  referralAnnualCap: 10,
  adjustApprovalAbove: 2500,
  quoteMinUsd: 100,
  quoteMinInr: 8300,
  quoteCallMinUsd: 500,
  quoteCallMinInr: 41500,
  usdToInr: 83,
  tierCloseNights: 3,
  tierCloseMonthsLeft: 2,
  expiryCallMinPoints: 5000,
  priceDropPct: 10,
  winbackMaxPct: { Top: 15, High: 10, Medium: 5, Low: 5 } as Record<ValueBand, number>,
  winbackMaxCycles: 2,
  maxMarketingMsgs30d: 4,
  maxMarketingCalls90d: 1,
  maxServiceMsgs7d: 3,
  marketingCallWindow: "Weekdays 10:00–19:00",
  holdoutPct: 5,
};

export type Tier = "Member" | "Silver" | "Gold" | "Platinum";
export type ValueBand = "Top" | "High" | "Medium" | "Low";
export type Lifecycle =
  | "Prospect"
  | "First-time"
  | "Repeat"
  | "Loyal"
  | "At risk"
  | "Lapsed"
  | "Churned";
export type TravellerType = "Family" | "Couple" | "Business" | "Group" | "Package traveller";
export type SpendCategory = "ROOM" | "EXTRAS" | "PACKAGES" | "TAX" | "THIRD_PARTY" | "COMPLIMENTARY" | "REFUNDED";
export type TriggerType = "service" | "marketing";

export interface Stay {
  end: string;
  nights: number;
  property?: string;
  season?: string;
  adults?: number;
  children?: number;
  revenue?: number;
}

export interface SpendLine {
  category: SpendCategory;
  amount: number;
}

export interface PointsLot {
  points: number;
  earnedAt: string;
  expiresAt?: string;
  sourceRef?: string;
}

export interface ContactEntry {
  at: string;
  channel: "whatsapp" | "call" | "email";
  type: TriggerType;
  module: "Loyalty" | "Upsell";
  trigger?: string;
}

export interface GuestConsents {
  whatsappMarketing: boolean;
  callMarketing: boolean;
  birthday: boolean;
  doNotCall?: boolean;
  stopMarketing?: boolean;
}

export interface MemberState {
  number: string;
  tier: Tier;
  joinedAt: string;
  nightsThisYear: number;
  staysThisYear: number;
  referralsThisYear?: number;
  deficitCarry?: number;
}

export interface GuestProfile {
  id: string;
  name: string;
  bookingRef?: string;
  phone?: string;
  email?: string;
  member?: MemberState | null;
  stays: Stay[];
  upcomingStay?: { arrive: string; depart: string };
  lastRating?: number;
  recoveryNeeded?: boolean;
  openDisruption?: boolean;
  openComplaint?: boolean;
  inCurrentStay?: boolean;
  holdout?: boolean;
  consents: GuestConsents;
  contacts: ContactEntry[];
  r?: number;
  f?: number;
  m?: number;
  travellerType?: TravellerType;
  watched?: { watchedPrice: number; currentPrice: number };
  quote?: { valueInr: number; expiredAt: string; recoveredOnce?: boolean; booked?: boolean };
  winbackCycles?: number;
  birthdayInDays?: number;
  anniversaryMonths?: number;
  benefitExpiresInDays?: number;
  referralJustCompleted?: boolean;
  recoveryResolvedDaysAgo?: number;
  recoverySatisfied?: boolean;
  seasonalDue?: boolean;
  pointsPostedToday?: number;
  tierUpgradedTo?: Tier;
  loyaltyProgramme?: boolean;
  note?: string;
}

export interface TriggerDef {
  id: string;
  name: string;
  appliesTo: string;
  fires: string;
  channel: string;
  action: string;
  type: TriggerType;
  template: string;
}

export const TIERS: { tier: Tier; qualification: string; benefits: string }[] = [
  { tier: "Member", qualification: "Free to join", benefits: "Member rate (−5%), points, free Wi-Fi, WhatsApp concierge priority" },
  { tier: "Silver", qualification: "5 nights or 2 stays in the calendar year", benefits: "+25% bonus points, late checkout until 12:00 subject to availability" },
  { tier: "Gold", qualification: "20 nights in the calendar year", benefits: "+50% bonus points, room upgrade on arrival (subject to availability), late checkout until 14:00, welcome amenity" },
  { tier: "Platinum", qualification: "50 nights in the calendar year", benefits: "+100% bonus points, guaranteed upgrade one category (when booked 72 h ahead), late checkout until 16:00, breakfast for two, dedicated human contact" },
];

export const TRIGGER_PRIORITY = [
  "ET-06",
  "ET-13",
  "ET-03",
  "ET-04",
  "ET-14",
  "ET-15",
  "ET-12",
  "ET-01",
  "ET-09",
  "ET-10",
  "ET-05",
  "ET-07",
  "ET-08",
  "ET-11",
  "ET-02",
] as const;

export const TRIGGERS: TriggerDef[] = [
  { id: "ET-01", name: "Quote or hold abandoned", appliesTo: "Prospects with a quote over the minimum", fires: "Next day 11:00; AI call at D + 2 for high value", channel: "WhatsApp, AI call", action: "Same dates, price check, help to book", type: "marketing", template: "lr_quote_recovery" },
  { id: "ET-02", name: "Non-member completes a stay", appliesTo: "First-time guests not enrolled", fires: "Day after checkout", channel: "WhatsApp", action: "Invite to join; retro points if they join within N days", type: "marketing", template: "lr_join" },
  { id: "ET-03", name: "Points posted", appliesTo: "Members", fires: "When points post after checkout", channel: "WhatsApp", action: "Points earned, balance, what they can buy", type: "service", template: "lr_points_posted" },
  { id: "ET-04", name: "Tier upgrade", appliesTo: "Members", fires: "On qualification", channel: "WhatsApp; AI call for Gold+", action: "Congratulations, new benefits", type: "service", template: "lr_tier_up" },
  { id: "ET-05", name: "Close to next tier", appliesTo: "Members within N nights of the next tier", fires: "Monthly check", channel: "WhatsApp", action: "Nights needed, suggested short stay", type: "marketing", template: "lr_tier_close" },
  { id: "ET-06", name: "Points expiring", appliesTo: "Members with points expiring within 30 days", fires: "30 and 7 days before", channel: "WhatsApp; AI call at 7 days if balance ≥ N", action: "Ways to use or extend points", type: "service", template: "lr_points_expiring" },
  { id: "ET-07", name: "Birthday", appliesTo: "Guests who shared date of birth with consent", fires: "14 days before", channel: "WhatsApp", action: "Birthday stay offer or bonus points", type: "marketing", template: "lr_birthday" },
  { id: "ET-08", name: "Stay anniversary", appliesTo: "Guests 11 months after a stay", fires: "11 months after checkout", channel: "WhatsApp", action: "Same time again?", type: "marketing", template: "lr_anniversary" },
  { id: "ET-09", name: "Expected return window", appliesTo: "At-risk guests", fires: "When the window opens", channel: "WhatsApp; AI call for High and Top", action: "Personalised offer from past trips", type: "marketing", template: "lr_personal_offer" },
  { id: "ET-10", name: "Lapsed", appliesTo: "Lapsed guests", fires: "Win-back sequence", channel: "WhatsApp, email, AI call for High and Top", action: "Win-back offer", type: "marketing", template: "lr_winback" },
  { id: "ET-11", name: "Seasonal relevance", appliesTo: "Guests who travelled in the same season before", fires: "8 weeks before that season", channel: "WhatsApp", action: "Season-relevant offer", type: "marketing", template: "lr_personal_offer" },
  { id: "ET-12", name: "Watched dates price drop", appliesTo: "Guests who asked to be told", fires: "When price drops by X%", channel: "WhatsApp", action: "New price, book link", type: "service", template: "lr_price_drop" },
  { id: "ET-13", name: "Benefit unused and expiring", appliesTo: "Members with unused certificates", fires: "60 and 14 days before expiry", channel: "WhatsApp", action: "How to use it", type: "service", template: "lr_benefit_expiring" },
  { id: "ET-14", name: "Referral rewarded", appliesTo: "Members whose referred friend completed a stay", fires: "On completion", channel: "WhatsApp", action: "Bonus points credited", type: "service", template: "lr_referral" },
  { id: "ET-15", name: "Recovery completed", appliesTo: "Guests whose complaint was resolved", fires: "7 days after resolution, if satisfied", channel: "WhatsApp", action: "Thank-you; welcome-back gesture", type: "service", template: "lr_recovery_thanks" },
];

export const TEMPLATES: Record<string, string> = {
  lr_quote_recovery: "Still thinking about {{1}} for {{2}}? It's still available at {{3}} {{4}} in total. Want me to hold it for you?",
  lr_join: "Thanks for staying at {{1}}, {{2}}! Join our free programme and get {{3}} points for this stay, plus member rates next time.",
  lr_points_posted: "You earned {{1}} points for your stay at {{2}}. Balance: {{3}} points (worth {{4}} {{5}} off your next stay).",
  lr_tier_up: "Congratulations, {{1}}: you're now {{2}}! Your new benefits: {{3}}.",
  lr_tier_close: "You're {{1}} night(s) from {{2}} status this year. A short break before {{3}}?",
  lr_points_expiring: "{{1}} of your points expire on {{2}}. Use them for {{3}}, or earn any points before then to keep your account active.",
  lr_birthday: "Happy early birthday, {{1}}! Celebrate with us: {{2}} on stays between {{3}} and {{4}}.",
  lr_anniversary: "A year ago you were at {{1}}. Same time again? {{2}}",
  lr_personal_offer: "{{1}}, planning {{2}}? {{3}} at {{4}} from {{5}} {{6}}, {{7}}.",
  lr_winback: "It's been a while, {{1}}. We'd love to welcome you back to {{2}}: {{3}} for stays until {{4}}.",
  lr_price_drop: "Good news: {{1}} for {{2}} is now {{3}} {{4}} (was {{5}}).",
  lr_benefit_expiring: "Your {{1}} expires on {{2}}. Shall we help you use it?",
  lr_referral: "{{1}} stayed with us thanks to you! {{2}} bonus points added.",
  lr_recovery_thanks: "Thank you for giving us the chance to put things right, {{1}}. {{2}}",
};

export const CALL_SCRIPTS = [
  { id: "CALL-LR1", name: "Quote recovery", trigger: "ET-01", type: "marketing" as const, steps: ["Verify and ask about questions or a hold", "Quote today's price with free-cancel deadline", "Offer a 30-minute hold and payment link"] },
  { id: "CALL-LR2", name: "Points expiring", trigger: "ET-06", type: "service" as const, steps: ["Confirm expiring balance to the verified member", "Suggest a night or part-payment", "Help book with points or set WILL_USE"] },
  { id: "CALL-LR3", name: "Win-back or expected return", trigger: "ET-09 / ET-10", type: "marketing" as const, steps: ["Remind of the last stay", "Ask about plans this season", "Offer personal deal; escalate RECOVERY_NEEDED on a bad experience"] },
  { id: "CALL-LR4", name: "Tier upgrade welcome", trigger: "ET-04", type: "service" as const, steps: ["Congratulate Gold or Platinum", "List new benefits", "Capture room and amenity preferences"] },
];

export const DISPOSITIONS = [
  { code: "HELD_LINK_SENT", meaning: "Hold made and payment link sent" },
  { code: "BOOKED", meaning: "Booking made on the call" },
  { code: "PLANS_SHARED", meaning: "Guest shared future plans" },
  { code: "WILL_USE", meaning: "Member will use points later" },
  { code: "NOT_NOW", meaning: "Not planning now; pause 6 months" },
  { code: "NOT_INTERESTED", meaning: "Not interested; stop that trigger" },
  { code: "RECOVERY_NEEDED", meaning: "Past complaint raised; guest relations" },
  { code: "OPTED_OUT", meaning: "No more marketing" },
  { code: "NO_ANSWER", meaning: "Not connected" },
];

export const RULE_TABLE: { id: string; rule: string; value: string; mode: "Fixed" | "Always on" | "Toggle" }[] = [
  { id: "BR-LR-000", rule: "Module enabled per tenant; loyalty and re-engagement can switch separately", value: "On / On", mode: "Toggle" },
  { id: "BR-LR-010", rule: "Segments recomputed nightly and on stay, cancellation or rating", value: "–", mode: "Fixed" },
  { id: "BR-LR-011", rule: "Lifecycle thresholds as in 4.1", value: "2 / 4 / 18 / 36 months", mode: "Always on" },
  { id: "BR-LR-012", rule: "Expected return = 1.5 × median gap (min 3 months); single-stay 12 months", value: "1.5, 3, 12", mode: "Always on" },
  { id: "BR-LR-013", rule: "Duplicates matched by phone, email or loyalty number go to merge queue", value: "–", mode: "Fixed" },
  { id: "BR-LR-014", rule: "Segments are internal; no protected characteristics", value: "–", mode: "Fixed" },
  { id: "BR-LR-020", rule: "Each trigger on/off with timing, audience and offer", value: "Per trigger", mode: "Toggle" },
  { id: "BR-LR-021", rule: "Quote recovery only above minimum value, once per quote", value: "USD 100 / INR 8,300", mode: "Always on" },
  { id: "BR-LR-022", rule: "Tier-proximity nudge within N nights with M months left", value: "3 nights, 2 months", mode: "Always on" },
  { id: "BR-LR-023", rule: "Points-expiry AI call only above balance", value: "5,000 points", mode: "Always on" },
  { id: "BR-LR-024", rule: "Price-drop alert at X% or more", value: "10%", mode: "Always on" },
  { id: "BR-LR-025", rule: "Same-day priority: one highest trigger only", value: "Service before marketing", mode: "Always on" },
  { id: "BR-LR-030", rule: "Enrollment with consent, verified mobile and name", value: "–", mode: "Fixed" },
  { id: "BR-LR-031", rule: "Retro-credit stays completed up to N days before joining", value: "30 days", mode: "Toggle" },
  { id: "BR-LR-032", rule: "Earn rates per 100 (ex taxes): room, extras, packages", value: "5 / 5 / 3", mode: "Always on" },
  { id: "BR-LR-033", rule: "Tier bonus on base points", value: "Silver 25%, Gold 50%, Platinum 100%", mode: "Always on" },
  { id: "BR-LR-034", rule: "Points post after folio closed; each part rounds down", value: "24 h delay", mode: "Always on" },
  { id: "BR-LR-035", rule: "No points on taxes, third-party, complimentary or refunded; reverse on refund", value: "–", mode: "Fixed" },
  { id: "BR-LR-036", rule: "Redeem 1:1; minimum points; max % of booking", value: "1,000 / 50%", mode: "Always on" },
  { id: "BR-LR-037", rule: "Redemption needs OTP to verified mobile", value: "–", mode: "Fixed" },
  { id: "BR-LR-038", rule: "Points expire N months after earned; earning does not reset older lots", value: "24 months", mode: "Always on" },
  { id: "BR-LR-039", rule: "Tier evaluation on 1 Jan and on qualification; soft landing one tier", value: "On", mode: "Toggle" },
  { id: "BR-LR-041", rule: "Referral bonus each side; annual cap", value: "1,000 / 10", mode: "Toggle" },
  { id: "BR-LR-042", rule: "Manual adjustments above N need supervisor", value: "2,500", mode: "Always on" },
  { id: "BR-LR-050", rule: "Win-back offers from past trips", value: "–", mode: "Fixed" },
  { id: "BR-LR-051", rule: "Win-back value cap by band", value: "Top 15%, High 10%, others 5%", mode: "Always on" },
  { id: "BR-LR-052", rule: "Win-back cycles before churned", value: "2", mode: "Always on" },
  { id: "BR-LR-053", rule: "Churned guests: at most one marketing message a year", value: "–", mode: "Fixed" },
  { id: "BR-LR-090", rule: "Marketing suppressed for recovery, open disruption or open complaint", value: "–", mode: "Fixed" },
  { id: "BR-LR-091", rule: "Marketing needs consent; calls check do-not-call", value: "–", mode: "Fixed" },
  { id: "BR-LR-092", rule: "Shared marketing budget with Upsell", value: "4 msgs / 30 d, 1 call / 90 d", mode: "Always on" },
  { id: "BR-LR-093", rule: "Service messages capped", value: "3 / 7 days", mode: "Always on" },
  { id: "BR-LR-094", rule: "Marketing calls weekdays in the call window", value: "10:00–19:00", mode: "Always on" },
  { id: "BR-LR-095", rule: "STOP removes marketing; service continues", value: "–", mode: "Fixed" },
  { id: "BR-LR-096", rule: "Holdout group per trigger", value: "5%", mode: "Toggle" },
  { id: "BR-LR-097", rule: "No re-engagement marketing during a current stay", value: "–", mode: "Fixed" },
];

/* ---------- time helpers ---------- */

const DAY_MS = 24 * 60 * 60_000;

export function addMonths(value: string, months: number, time?: string): string {
  const [datePart, timePart = "00:00"] = value.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  const day = Math.min(d, lastDay);
  const pad = (n: number) => String(n).padStart(2, "0");
  const date = `${target.getUTCFullYear()}-${pad(target.getUTCMonth() + 1)}-${pad(day)}`;
  return `${date}T${time ?? timePart}`;
}

/** Whole calendar months from `from` to `to` (same day next year = 12). */
function monthsBetween(from: string, to: string): number {
  const a = new Date(toMs(from.slice(0, 10)));
  const b = new Date(toMs(to.slice(0, 10)));
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  if (b.getUTCDate() < a.getUTCDate()) months -= 1;
  return months;
}

function daysBetween(from: string, to: string): number {
  return Math.floor((toMs(to.slice(0, 10)) - toMs(from.slice(0, 10))) / DAY_MS);
}

function sortedStays(stays: Stay[]): Stay[] {
  return [...stays].sort((a, b) => toMs(a.end) - toMs(b.end));
}

/* ---------- lifecycle & RFM ---------- */

export function medianGapMonths(stays: Stay[]): number {
  const s = sortedStays(stays);
  if (s.length < 2) return LR_RULES.singleStayGapMonths;
  const gaps: number[] = [];
  for (let i = 1; i < s.length; i++) gaps.push(monthsBetween(s[i - 1].end, s[i].end));
  gaps.sort((a, b) => a - b);
  const mid = Math.floor(gaps.length / 2);
  const med = gaps.length % 2 ? gaps[mid] : (gaps[mid - 1] + gaps[mid]) / 2;
  return Math.max(med, LR_RULES.minGapMonths);
}

export function expectedReturn(profile: GuestProfile): { opens: string | null; why: string; rule: string } {
  const s = sortedStays(profile.stays);
  if (!s.length) return { opens: null, why: "No completed stay yet.", rule: "BR-LR-012" };
  // Single-stay guests use 12 months as the window itself (BR-LR-012); others use 1.5 × median gap.
  const single = s.length < 2;
  const gap = single ? LR_RULES.singleStayGapMonths : medianGapMonths(s);
  const factorGap = single ? gap : gap * LR_RULES.atRiskFactor;
  const opens = addMonths(s[s.length - 1].end, factorGap).slice(0, 10);
  return {
    opens,
    why: single
      ? `Single-stay window ${gap} months after last stay → opens ${opens}.`
      : `Median gap ${gap} months × ${LR_RULES.atRiskFactor} = ${factorGap} months after last stay → window opens ${opens}.`,
    rule: "BR-LR-012",
  };
}

export function lifecycleOf(profile: GuestProfile, at: string): { stage: Lifecycle; why: string; rule: string; recovery: boolean } {
  const recovery = !!(profile.recoveryNeeded || (profile.lastRating != null && profile.lastRating <= 2));
  const s = sortedStays(profile.stays).filter((x) => toMs(x.end) <= toMs(at));
  if (!s.length) {
    return { stage: "Prospect", why: "Quote, hold or enquiry with no completed stay.", rule: "BR-LR-011", recovery };
  }
  const last = s[s.length - 1].end;
  const monthsSince = monthsBetween(last, at);
  const win = expectedReturn({ ...profile, stays: s });
  const atDay = at.slice(0, 10);
  const windowOpen = !!(win.opens && toMs(atDay) >= toMs(win.opens) && !profile.upcomingStay);
  if (monthsSince >= LR_RULES.churnedMonths) {
    return { stage: "Churned", why: `${round2(monthsSince)} months since last stay (≥ ${LR_RULES.churnedMonths}).`, rule: "BR-LR-011", recovery };
  }
  // When the expected window opens on the same day as the 18-month line (annual travellers),
  // that day is At risk so ET-09 can fire; the next day is Lapsed (AC-LR-003 / AC-LR-004).
  if (monthsSince >= LR_RULES.lapsedMonths) {
    if (windowOpen && win.opens === atDay) {
      return { stage: "At risk", why: `Expected return opens today (${win.opens}). ${win.why}`, rule: "BR-LR-012", recovery };
    }
    return { stage: "Lapsed", why: `${round2(monthsSince)} months since last stay (≥ ${LR_RULES.lapsedMonths}).`, rule: "BR-LR-011", recovery };
  }
  if (windowOpen) {
    return { stage: "At risk", why: `No booking by expected return ${win.opens}. ${win.why}`, rule: "BR-LR-012", recovery };
  }
  const lookbackStart = addMonths(at, -LR_RULES.lookbackMonths);
  const inWindow = s.filter((x) => toMs(x.end) >= toMs(lookbackStart) && toMs(x.end) <= toMs(at));
  const goldPlus = profile.member && (profile.member.tier === "Gold" || profile.member.tier === "Platinum");
  if (inWindow.length >= LR_RULES.loyalStays || goldPlus) {
    return {
      stage: "Loyal",
      why: goldPlus ? `${profile.member!.tier} tier qualifies as Loyal.` : `${inWindow.length} stays in the last ${LR_RULES.lookbackMonths} months.`,
      rule: "BR-LR-011",
      recovery,
    };
  }
  if (inWindow.length >= LR_RULES.repeatStays) {
    return { stage: "Repeat", why: `${inWindow.length} completed stays within ${LR_RULES.lookbackMonths} months of each other.`, rule: "BR-LR-011", recovery };
  }
  return { stage: "First-time", why: "One completed stay in the lookback window.", rule: "BR-LR-011", recovery };
}

export function rfm(profile: GuestProfile, base?: { r: number; f: number; m: number }): { r: number; f: number; m: number; why: string; rule: string } {
  const r = base?.r ?? profile.r ?? 1;
  const f = base?.f ?? profile.f ?? 1;
  const m = base?.m ?? profile.m ?? 1;
  return { r, f, m, why: `R ${r} + F ${f} + M ${m} = ${r + f + m}.`, rule: "4.2" };
}

export function valueBand(r: number, f: number, m: number): { band: ValueBand; why: string; rule: string } {
  const sum = r + f + m;
  const band: ValueBand = sum >= LR_RULES.valueTop ? "Top" : sum >= LR_RULES.valueHigh ? "High" : sum >= LR_RULES.valueMedium ? "Medium" : "Low";
  return { band, why: `R+F+M = ${sum} → ${band} (Top ≥ ${LR_RULES.valueTop}, High ${LR_RULES.valueHigh}–12, Medium 7–9, Low ≤ 6).`, rule: "4.2" };
}

export function travellerType(profile: GuestProfile): { type: TravellerType; why: string; rule: string } {
  if (profile.travellerType) return { type: profile.travellerType, why: `Derived from stay pattern: ${profile.travellerType}.`, rule: "4.3" };
  const recent = sortedStays(profile.stays).slice(-3);
  const withKids = recent.filter((s) => (s.children ?? 0) > 0).length;
  if (withKids >= 2) return { type: "Family", why: "Children on two or more of the last three bookings.", rule: "4.3" };
  return { type: "Couple", why: "Default leisure party without children pattern.", rule: "4.3" };
}

/* ---------- points ---------- */

export function earnPoints(
  lines: SpendLine[],
  tier: Tier,
): { base: number; bonus: number; total: number; parts: { category: string; base: number }[]; why: string; rule: string } {
  const parts: { category: string; base: number }[] = [];
  let base = 0;
  for (const line of lines) {
    if (line.category === "TAX" || line.category === "THIRD_PARTY" || line.category === "COMPLIMENTARY" || line.category === "REFUNDED") {
      parts.push({ category: line.category, base: 0 });
      continue;
    }
    const rate =
      line.category === "ROOM" ? LR_RULES.earnRoomPer100 : line.category === "PACKAGES" ? LR_RULES.earnPackagesPer100 : LR_RULES.earnExtrasPer100;
    const pts = Math.floor(line.amount / 100) * rate;
    parts.push({ category: line.category, base: pts });
    base += pts;
  }
  const bonusPct = LR_RULES.tierBonus[tier] ?? 0;
  const bonus = Math.floor((base * bonusPct) / 100);
  const total = base + bonus;
  return {
    base,
    bonus,
    total,
    parts,
    why: parts
      .filter((p) => p.base > 0)
      .map((p) => `${p.category} ${p.base}`)
      .concat(bonus ? [`${tier} bonus ${bonusPct}% → ${bonus}`] : [])
      .concat([`total ${total}`])
      .join(" + "),
    rule: "BR-LR-032 / BR-LR-033",
  };
}

export function reversePoints(
  refundAmount: number,
  tier: Tier,
  balance: number,
  deficitCarry = 0,
): { reverse: number; newBalance: number; nextDeficit: number; why: string; rule: string } {
  const base = Math.floor(refundAmount / 100) * LR_RULES.earnRoomPer100;
  const bonus = Math.floor((base * (LR_RULES.tierBonus[tier] ?? 0)) / 100);
  const reverse = base + bonus;
  const available = balance;
  if (reverse <= available) {
    return {
      reverse,
      newBalance: available - reverse,
      nextDeficit: deficitCarry,
      why: `INR ${refundAmount} → ${base} base + ${bonus} tier-bonus share = ${reverse} reversed.`,
      rule: "BR-LR-035",
    };
  }
  const short = reverse - available;
  return {
    reverse,
    newBalance: 0,
    nextDeficit: deficitCarry + short,
    why: `Reverse ${reverse}; balance kept at 0; next earnings reduced by ${short}.`,
    rule: "BR-LR-035 / EX-LR-003",
  };
}

export function redeemQuote(
  balance: number,
  bookingTotal: number,
): { offered: boolean; pointsUsed: number; cashByLink: number; why: string; rule: string } {
  if (balance < LR_RULES.burnMinPoints) {
    return { offered: false, pointsUsed: 0, cashByLink: bookingTotal, why: `Balance ${balance} is below the ${LR_RULES.burnMinPoints} minimum.`, rule: "BR-LR-036" };
  }
  const cap = Math.floor((bookingTotal * LR_RULES.burnMaxPct) / 100);
  const pointsUsed = Math.min(balance, cap);
  const cashByLink = bookingTotal - pointsUsed;
  return {
    offered: true,
    pointsUsed,
    cashByLink,
    why: `${pointsUsed} points (cap ${LR_RULES.burnMaxPct}% = ${cap}); ${cashByLink} by payment link.`,
    rule: "BR-LR-036",
  };
}

export function expireLots(lots: PointsLot[], at: string): { expired: PointsLot[]; remaining: PointsLot[]; why: string; rule: string } {
  const expired: PointsLot[] = [];
  const remaining: PointsLot[] = [];
  for (const lot of [...lots].sort((a, b) => toMs(a.earnedAt) - toMs(b.earnedAt))) {
    const expires = lot.expiresAt ?? addMonths(lot.earnedAt, LR_RULES.pointsExpiryMonths).slice(0, 10);
    if (toMs(at.slice(0, 10)) >= toMs(expires)) expired.push({ ...lot, expiresAt: expires });
    else remaining.push({ ...lot, expiresAt: expires });
  }
  return {
    expired,
    remaining,
    why: `${expired.reduce((s, l) => s + l.points, 0)} expire; ${remaining.reduce((s, l) => s + l.points, 0)} remain. Oldest first; earning does not reset older lots.`,
    rule: "BR-LR-038",
  };
}

export function returnRedeemedPoints(lots: PointsLot[]): { lots: PointsLot[]; why: string; rule: string } {
  return { lots, why: "Cancelled booking returns points with their original expiry dates.", rule: "7.3 / AC-LR-020" };
}

/* ---------- tier & membership ---------- */

export function qualifyTier(nights: number, stays: number): Tier {
  if (nights >= LR_RULES.tierNights.Platinum) return "Platinum";
  if (nights >= LR_RULES.tierNights.Gold) return "Gold";
  if (nights >= LR_RULES.tierNights.Silver || stays >= LR_RULES.silverStays) return "Silver";
  return "Member";
}

const TIER_RANK: Record<Tier, number> = { Member: 0, Silver: 1, Gold: 2, Platinum: 3 };
const TIER_BY_RANK: Tier[] = ["Member", "Silver", "Gold", "Platinum"];

export function tierEvaluation(
  member: { tier: Tier; nightsThisYear: number; staysThisYear: number },
  at: string,
  opts?: { annual?: boolean },
): { tier: Tier; why: string; rule: string } {
  const earned = qualifyTier(member.nightsThisYear, member.staysThisYear);
  const isJan1 = at.slice(5, 10) === "01-01" || opts?.annual;
  if (!isJan1) {
    if (TIER_RANK[earned] > TIER_RANK[member.tier]) {
      return { tier: earned, why: `Qualified mid-year for ${earned} (${member.nightsThisYear} nights / ${member.staysThisYear} stays).`, rule: "BR-LR-039" };
    }
    return { tier: member.tier, why: `No mid-year change; still ${member.tier}.`, rule: "BR-LR-039" };
  }
  if (TIER_RANK[earned] >= TIER_RANK[member.tier]) {
    return { tier: earned, why: `1 January renewal: qualifies for ${earned}.`, rule: "BR-LR-039" };
  }
  if (LR_RULES.softLanding) {
    const down = TIER_BY_RANK[Math.max(0, TIER_RANK[member.tier] - 1)];
    return { tier: down, why: `Soft landing: ${member.tier} with ${member.nightsThisYear} nights → ${down} (one tier down).`, rule: "BR-LR-039" };
  }
  return { tier: earned, why: `Annual downgrade to ${earned}.`, rule: "BR-LR-039" };
}

export function retroCredit(stayEnd: string, joinedAt: string): { credited: boolean; why: string; rule: string } {
  const days = daysBetween(stayEnd, joinedAt);
  const credited = days >= 0 && days <= LR_RULES.retroDays;
  return {
    credited,
    why: `Stay ended ${days} days before joining; window is ${LR_RULES.retroDays} days → ${credited ? "credited" : "not credited"}.`,
    rule: "BR-LR-031",
  };
}

export function referralCheck(
  referrer: { phone?: string; email?: string; card?: string; referralsThisYear: number },
  friend: { phone?: string; email?: string; card?: string },
): { ok: boolean; why: string; rule: string } {
  if (referrer.phone && friend.phone && referrer.phone === friend.phone) {
    return { ok: false, why: "Same phone as referrer — self-referral blocked.", rule: "7.6 / EX-LR-009" };
  }
  if (referrer.email && friend.email && referrer.email.toLowerCase() === friend.email.toLowerCase()) {
    return { ok: false, why: "Same email as referrer — self-referral blocked.", rule: "7.6 / EX-LR-009" };
  }
  if (referrer.card && friend.card && referrer.card === friend.card) {
    return { ok: false, why: "Same payment card as referrer — self-referral blocked.", rule: "7.6 / EX-LR-009" };
  }
  if (referrer.referralsThisYear >= LR_RULES.referralAnnualCap) {
    return { ok: false, why: `Annual referral cap of ${LR_RULES.referralAnnualCap} reached.`, rule: "BR-LR-041" };
  }
  return { ok: true, why: `Both get ${LR_RULES.referralPoints} bonus points.`, rule: "BR-LR-041" };
}

export function adjustmentNeedsApproval(points: number): { needsApproval: boolean; why: string; rule: string } {
  const needsApproval = points > LR_RULES.adjustApprovalAbove;
  return {
    needsApproval,
    why: needsApproval
      ? `${points} is above ${LR_RULES.adjustApprovalAbove} — supervisor approval needed.`
      : `${points} is at or below ${LR_RULES.adjustApprovalAbove} — applied.`,
    rule: "BR-LR-042",
  };
}

/* ---------- triggers & policy ---------- */

export function quoteRecovery(
  quote: { valueInr: number; expiredAt: string; recoveredOnce?: boolean; booked?: boolean },
  at: string,
  opts?: { callConsent?: boolean },
): { sendWhatsApp: boolean; placeCall: boolean; why: string; rule: string } {
  if (quote.booked || quote.recoveredOnce) {
    return { sendWhatsApp: false, placeCall: false, why: "Already recovered or booked — never a third contact.", rule: "BR-LR-021" };
  }
  if (quote.valueInr < LR_RULES.quoteMinInr) {
    return { sendWhatsApp: false, placeCall: false, why: `Quote INR ${quote.valueInr} is below the INR ${LR_RULES.quoteMinInr} (USD ${LR_RULES.quoteMinUsd}) minimum.`, rule: "BR-LR-021" };
  }
  const nextDay = addDays(quote.expiredAt, 1, "11:00");
  const callDay = addDays(quote.expiredAt, 2, "11:00");
  const sendWhatsApp = toMs(at) >= toMs(nextDay);
  const placeCall =
    sendWhatsApp &&
    quote.valueInr >= LR_RULES.quoteCallMinInr &&
    !!opts?.callConsent &&
    toMs(at) >= toMs(callDay);
  return {
    sendWhatsApp,
    placeCall,
    why: sendWhatsApp
      ? placeCall
        ? `ET-01 WhatsApp due; CALL-LR1 because value ≥ INR ${LR_RULES.quoteCallMinInr} and call consent given.`
        : `ET-01 WhatsApp due once; call only at ≥ INR ${LR_RULES.quoteCallMinInr} with consent.`
      : `WhatsApp fires next day 11:00 (${nextDay.slice(0, 16)}).`,
    rule: "BR-LR-021",
  };
}

export function tierClose(
  member: { tier: Tier; nightsThisYear: number },
  at: string,
  yearEnd = `${at.slice(0, 4)}-12-31`,
): { send: boolean; nightsShort: number; monthsLeft: number; why: string; rule: string } {
  const next = TIER_BY_RANK[Math.min(3, TIER_RANK[member.tier] + 1)];
  const need = LR_RULES.tierNights[next];
  const nightsShort = Math.max(0, need - member.nightsThisYear);
  const monthsLeft = monthsBetween(at, yearEnd);
  const send = nightsShort > 0 && nightsShort <= LR_RULES.tierCloseNights && monthsLeft >= LR_RULES.tierCloseMonthsLeft;
  return {
    send,
    nightsShort,
    monthsLeft: round2(monthsLeft),
    why: `${nightsShort} nights short of ${next} with ${round2(monthsLeft)} months left → ${send ? "ET-05 sent" : "not sent"} (need ≤ ${LR_RULES.tierCloseNights} nights and ≥ ${LR_RULES.tierCloseMonthsLeft} months).`,
    rule: "BR-LR-022",
  };
}

export function priceDrop(watched: number, current: number): { send: boolean; dropPct: number; why: string; rule: string } {
  const dropPct = watched <= 0 ? 0 : round2(((watched - current) / watched) * 100);
  const send = dropPct >= LR_RULES.priceDropPct;
  return {
    send,
    dropPct,
    why: `${dropPct}% drop ${send ? "≥" : "<"} ${LR_RULES.priceDropPct}% → ${send ? "ET-12" : "no alert"}.`,
    rule: "BR-LR-024",
  };
}

export function winbackOffer(
  profile: GuestProfile,
  expectedValue: number,
): { amount: number; churned: boolean; why: string; rule: string } {
  const cycles = profile.winbackCycles ?? 0;
  if (cycles >= LR_RULES.winbackMaxCycles) {
    return { amount: 0, churned: true, why: `${cycles} win-back cycles without a booking → treated as churned.`, rule: "BR-LR-052" };
  }
  const scores = rfm(profile);
  const band = valueBand(scores.r, scores.f, scores.m).band;
  const pct = LR_RULES.winbackMaxPct[band];
  const amount = Math.floor((expectedValue * pct) / 100);
  return { amount, churned: false, why: `${band} band cap ${pct}% of INR ${expectedValue} → up to INR ${amount}.`, rule: "BR-LR-051" };
}

export function expiryCall(pointsExpiring: number): { whatsapp: boolean; call: boolean; why: string; rule: string } {
  const call = pointsExpiring >= LR_RULES.expiryCallMinPoints;
  return {
    whatsapp: true,
    call,
    why: `${pointsExpiring} expiring → WhatsApp${call ? " + CALL-LR2" : " only"} (call at ≥ ${LR_RULES.expiryCallMinPoints}).`,
    rule: "BR-LR-023",
  };
}

export interface TriggerHit {
  trigger: string;
  channel: string;
  call?: boolean;
  template: string;
  type: TriggerType;
}

export interface Suppression {
  trigger: string;
  code: string;
  rule: string;
  reason: string;
}

export interface EvaluateOptions {
  loyaltyEnabled?: boolean;
  reengageEnabled?: boolean;
  lots?: PointsLot[];
  extraMarketingMsgs?: number;
}

function contactCounts(contacts: ContactEntry[], at: string) {
  const t = toMs(at);
  const marketingMsgs30 = contacts.filter((c) => c.type === "marketing" && c.channel !== "call" && t - toMs(c.at) <= 30 * DAY_MS).length;
  const marketingCalls90 = contacts.filter((c) => c.type === "marketing" && c.channel === "call" && t - toMs(c.at) <= 90 * DAY_MS).length;
  const service7 = contacts.filter((c) => c.type === "service" && t - toMs(c.at) <= 7 * DAY_MS).length;
  return { marketingMsgs30, marketingCalls90, service7 };
}

function candidateTriggers(profile: GuestProfile, at: string, lots: PointsLot[]): TriggerHit[] {
  const hits: TriggerHit[] = [];
  const life = lifecycleOf(profile, at);
  const member = profile.member;

  if (profile.quote && !profile.quote.booked) {
    const q = quoteRecovery(profile.quote, at, { callConsent: profile.consents.callMarketing });
    if (q.sendWhatsApp) {
      hits.push({ trigger: "ET-01", channel: "whatsapp", call: q.placeCall, template: "lr_quote_recovery", type: "marketing" });
    }
  }

  if (!member && life.stage === "First-time") {
    // ET-02 is situational; only when desk flags a recent checkout invite due
  }

  if (member && profile.pointsPostedToday) {
    hits.push({ trigger: "ET-03", channel: "whatsapp", template: "lr_points_posted", type: "service" });
  }

  if (member && profile.tierUpgradedTo) {
    hits.push({
      trigger: "ET-04",
      channel: "whatsapp",
      call: profile.tierUpgradedTo === "Gold" || profile.tierUpgradedTo === "Platinum",
      template: "lr_tier_up",
      type: "service",
    });
  }

  if (member) {
    const close = tierClose(member, at);
    if (close.send) hits.push({ trigger: "ET-05", channel: "whatsapp", template: "lr_tier_close", type: "marketing" });
  }

  if (member && lots.length) {
    const soon = lots.filter((l) => {
      const exp = l.expiresAt ?? addMonths(l.earnedAt, LR_RULES.pointsExpiryMonths).slice(0, 10);
      const d = daysBetween(at, exp);
      return d === 7 || d === 30;
    });
    if (soon.length) {
      const pts = soon.reduce((s, l) => s + l.points, 0);
      const call = expiryCall(pts);
      hits.push({ trigger: "ET-06", channel: "whatsapp", call: call.call && daysBetween(at, soon[0].expiresAt ?? addMonths(soon[0].earnedAt, LR_RULES.pointsExpiryMonths)) === 7, template: "lr_points_expiring", type: "service" });
    }
  }

  if (profile.birthdayInDays === 14 && profile.consents.birthday) {
    hits.push({ trigger: "ET-07", channel: "whatsapp", template: "lr_birthday", type: "marketing" });
  }

  if (profile.anniversaryMonths === 11) {
    hits.push({ trigger: "ET-08", channel: "whatsapp", template: "lr_anniversary", type: "marketing" });
  }

  if (life.stage === "At risk") {
    hits.push({ trigger: "ET-09", channel: "whatsapp", call: false, template: "lr_personal_offer", type: "marketing" });
  }

  if (life.stage === "Lapsed" || life.stage === "Churned") {
    hits.push({ trigger: "ET-10", channel: "whatsapp", template: "lr_winback", type: "marketing" });
  }

  if (profile.seasonalDue) {
    hits.push({ trigger: "ET-11", channel: "whatsapp", template: "lr_personal_offer", type: "marketing" });
  }

  if (profile.watched) {
    const drop = priceDrop(profile.watched.watchedPrice, profile.watched.currentPrice);
    if (drop.send) hits.push({ trigger: "ET-12", channel: "whatsapp", template: "lr_price_drop", type: "service" });
  }

  if (member && profile.benefitExpiresInDays != null && (profile.benefitExpiresInDays === 60 || profile.benefitExpiresInDays === 14)) {
    hits.push({ trigger: "ET-13", channel: "whatsapp", template: "lr_benefit_expiring", type: "service" });
  }

  if (member && profile.referralJustCompleted) {
    hits.push({ trigger: "ET-14", channel: "whatsapp", template: "lr_referral", type: "service" });
  }

  if (profile.recoveryResolvedDaysAgo === 7 && profile.recoverySatisfied) {
    hits.push({ trigger: "ET-15", channel: "whatsapp", template: "lr_recovery_thanks", type: "service" });
  }

  return hits;
}

export function evaluateTriggers(
  profile: GuestProfile,
  at: string,
  ledger: ContactEntry[] = profile.contacts,
  opts: EvaluateOptions = {},
): { sent: TriggerHit[]; suppressed: Suppression[]; counts: ReturnType<typeof contactCounts> } {
  const loyaltyEnabled = opts.loyaltyEnabled ?? LR_RULES.loyaltyEnabled;
  const reengageEnabled = opts.reengageEnabled ?? LR_RULES.reengageEnabled;
  const lots = opts.lots ?? [];
  const sent: TriggerHit[] = [];
  const suppressed: Suppression[] = [];
  const counts = contactCounts(ledger, at);
  counts.marketingMsgs30 += opts.extraMarketingMsgs ?? 0;

  const candidates = candidateTriggers(profile, at, lots);
  candidates.sort((a, b) => TRIGGER_PRIORITY.indexOf(a.trigger as (typeof TRIGGER_PRIORITY)[number]) - TRIGGER_PRIORITY.indexOf(b.trigger as (typeof TRIGGER_PRIORITY)[number]));

  const reengageOnly = new Set(["ET-01", "ET-02", "ET-05", "ET-07", "ET-08", "ET-09", "ET-10", "ET-11"]);
  const loyaltyOnly = new Set(["ET-03", "ET-04", "ET-06", "ET-13", "ET-14"]);

  let marketingChosen = false;
  let serviceChosen = false;
  let serviceSent = counts.service7;

  for (const hit of candidates) {
    if (!loyaltyEnabled && loyaltyOnly.has(hit.trigger)) {
      suppressed.push({ trigger: hit.trigger, code: "module_off", rule: "BR-LR-000", reason: "Loyalty programme is switched off." });
      continue;
    }
    if (!reengageEnabled && reengageOnly.has(hit.trigger)) {
      suppressed.push({ trigger: hit.trigger, code: "module_off", rule: "BR-LR-000", reason: "Re-engagement is switched off." });
      continue;
    }
    if (!loyaltyEnabled && !reengageEnabled) {
      suppressed.push({ trigger: hit.trigger, code: "module_off", rule: "BR-LR-000", reason: "Loyalty module is switched off." });
      continue;
    }

    if (hit.type === "marketing") {
      if (profile.recoveryNeeded || profile.openDisruption || profile.openComplaint) {
        suppressed.push({ trigger: hit.trigger, code: "recovery", rule: "BR-LR-090", reason: "Recovery needed, open disruption or open complaint." });
        continue;
      }
      if (profile.consents.stopMarketing || !profile.consents.whatsappMarketing) {
        suppressed.push({ trigger: hit.trigger, code: "consent", rule: "BR-LR-091 / BR-LR-095", reason: "No marketing consent on WhatsApp (STOP or opt-out)." });
        continue;
      }
      if (profile.inCurrentStay && (hit.trigger === "ET-09" || hit.trigger === "ET-10" || hit.trigger === "ET-11" || hit.trigger === "ET-05" || hit.trigger === "ET-07" || hit.trigger === "ET-08" || hit.trigger === "ET-01" || hit.trigger === "ET-02")) {
        suppressed.push({ trigger: hit.trigger, code: "in_stay", rule: "BR-LR-097", reason: "Guest is in a current stay; no re-engagement marketing." });
        continue;
      }
      if (profile.holdout) {
        suppressed.push({ trigger: hit.trigger, code: "holdout", rule: "BR-LR-096", reason: "Holdout arm — not contacted." });
        continue;
      }
      if (counts.marketingMsgs30 >= LR_RULES.maxMarketingMsgs30d) {
        suppressed.push({ trigger: hit.trigger, code: "budget_msgs", rule: "BR-LR-092", reason: `Shared marketing budget: already ${counts.marketingMsgs30} messages in 30 days (cap ${LR_RULES.maxMarketingMsgs30d}).` });
        continue;
      }
      if (hit.call) {
        if (profile.consents.doNotCall || !profile.consents.callMarketing) {
          suppressed.push({ trigger: hit.trigger, code: "call_consent", rule: "BR-LR-091", reason: "No call consent or on do-not-call." });
          hit.call = false;
        } else if (counts.marketingCalls90 >= LR_RULES.maxMarketingCalls90d) {
          suppressed.push({ trigger: `${hit.trigger}-call`, code: "budget_calls", rule: "BR-LR-092", reason: `Marketing call already placed in the last 90 days (cap ${LR_RULES.maxMarketingCalls90d}).` });
          hit.call = false;
        }
      }
      if (marketingChosen || serviceChosen) {
        suppressed.push({ trigger: hit.trigger, code: "priority", rule: "BR-LR-025", reason: "A higher-priority trigger already goes today." });
        continue;
      }
      sent.push(hit);
      marketingChosen = true;
      counts.marketingMsgs30 += 1;
      continue;
    }

    // service
    if (profile.holdout && hit.trigger === "ET-09") {
      // holdout mainly marketing; service still goes unless marked
    }
    if (serviceSent >= LR_RULES.maxServiceMsgs7d) {
      suppressed.push({ trigger: hit.trigger, code: "service_cap", rule: "BR-LR-093", reason: `Service cap ${LR_RULES.maxServiceMsgs7d} per 7 days reached — deferred.` });
      continue;
    }
    if (serviceChosen || marketingChosen) {
      suppressed.push({ trigger: hit.trigger, code: "priority", rule: "BR-LR-025", reason: "A higher-priority trigger already goes today." });
      continue;
    }
    sent.push(hit);
    serviceChosen = true;
    serviceSent += 1;
  }

  return { sent, suppressed, counts: contactCounts([...ledger, ...sent.map((s) => ({ at, channel: "whatsapp" as const, type: s.type, module: "Loyalty" as const, trigger: s.trigger }))], at) };
}

export function earnPayload(memberId: string, sourceRef: string, lines: SpendLine[], tier: Tier, currency = "INR", expiresOn?: string) {
  const earned = earnPoints(lines, tier);
  return {
    type: "EARN",
    source_ref: sourceRef,
    member_id: memberId,
    lines: earned.parts
      .filter((p) => p.base > 0)
      .map((p) => {
        const line = lines.find((l) => l.category === p.category)!;
        const rate = p.category === "PACKAGES" ? LR_RULES.earnPackagesPer100 : p.category === "ROOM" ? LR_RULES.earnRoomPer100 : LR_RULES.earnExtrasPer100;
        return { category: p.category, eligible_amount: line.amount, rate_per_100: rate, base_points: p.base };
      }),
    tier_bonus: { tier: tier.toUpperCase(), pct: LR_RULES.tierBonus[tier], points: earned.bonus },
    total_points: earned.total,
    currency,
    expires_on: expiresOn ?? addMonths("2026-12-24", LR_RULES.pointsExpiryMonths).slice(0, 10),
  };
}

export function fillTemplate(id: string, values: string[]): string {
  let body = TEMPLATES[id] ?? id;
  values.forEach((v, i) => {
    body = body.replace(`{{${i + 1}}}`, v);
  });
  return body;
}
