/**
 * Upsell rules engine (BRD: Upsell).
 * Pure functions: eligibility, relevance, ranking, upgrade pricing, flight timing, weather signals.
 */
import { addDays, fmtDate, fromMs, round2, toMs } from "./booking-engine";

export { DESK_NOW, fmtDate, money } from "./booking-engine";

export const UP_RULES = {
  resumeAfterH: 24,
  lowRatingPauseDays: 7,
  maxMsgsWeek: 2,
  maxMsgsStay: 4,
  protectRooms: 1,
  declineCooloffDays: 14,
  maxOffersPerCall: 2,
  minScore: 2,
  priceHoldH: 24,
  bundleMinDiscountPct: 15,
  maxDiscountPct: 30,
  upgradeFactors: [
    { label: "More than 7 days", minDays: 8, factor: 0.6 },
    { label: "3–7 days", minDays: 3, factor: 0.55 },
    { label: "1–2 days", minDays: 1, factor: 0.45 },
    { label: "Arrival day", minDays: 0, factor: 0.35 },
  ],
  highOccupancyPct: 85,
  highOccupancyFactor: 0.9,
  lateCheckout: { fixedUntil: "15:00", fixedPrice: { INR: 2500, EUR: 40 }, halfRateUntil: "18:00" },
  rainPct: 60,
  heatC: 35,
  comfort: [22, 32] as [number, number],
  forecastMaxDays: 5,
  earlyArrivalH: 3,
  lateDepartureH: 3,
  airportBuffer: { international: 180, domestic: 120 },
  holdoutPct: 5,
  guardrailOptOutPct: 50,
  guardrailSatisfaction: -0.3,
};

export type Stage = "B" | "PB" | "PA" | "AR" | "IS" | "DP" | "PS";

export const STAGE_LABELS: Record<Stage, string> = {
  B: "At booking",
  PB: "Post-booking",
  PA: "Pre-arrival",
  AR: "Arrival day",
  IS: "In stay",
  DP: "Departure",
  PS: "Post-stay",
};

/* ---------- catalogue (section 4) ---------- */

export type PriceRule =
  | { kind: "fixed"; INR: number; EUR: number; per: "stay" | "night" | "person" | "booking" }
  | { kind: "upgrade" }
  | { kind: "late_checkout" }
  | { kind: "bundle"; components: string[]; discountPct: number };

export interface Offer {
  id: string;
  name: string;
  card: string;
  group: string;
  slot: string;
  product: "stay" | "package" | "both";
  stages: Stage[];
  source: string;
  fulfilment: string;
  signals: string;
  price: PriceRule;
  marginPct: number;
  cancellation: string;
  ageMin?: number;
  legalMarkets?: string[];
  indoor?: boolean;
  outdoor?: boolean;
  topics?: string[];
}

const free24 = "Free cancellation until 24 hours before the service";

export const CATALOGUE: Offer[] = [
  { id: "UO-01", name: "Paid room upgrade", card: "Wake up to the sea, with extra space.", group: "Room and stay", slot: "upgrade", product: "stay", stages: ["PA", "AR"], source: "PMS inventory, dynamic price", fulfilment: "PMS room-type change (guaranteed)", signals: "Couple, occasion, 3+ nights, loyalty tier, past upgrades", price: { kind: "upgrade" }, marginPct: 90, cancellation: "Free cancellation until 24 hours before arrival" },
  { id: "UO-02", name: "Guaranteed early check-in", card: "Your room ready when you land.", group: "Room and stay", slot: "times", product: "stay", stages: ["PA", "AR"], source: "PMS: room free the night before", fulfilment: "PMS arrival time", signals: "Morning flight arrival, long journey", price: { kind: "fixed", INR: 2000, EUR: 35, per: "stay" }, marginPct: 95, cancellation: "Free cancellation until 24 hours before arrival" },
  { id: "UO-03", name: "Late checkout", card: "Keep the room until it's time to leave.", group: "Room and stay", slot: "times", product: "stay", stages: ["IS", "DP"], source: "PMS: no arrival into that room", fulfilment: "PMS departure time", signals: "Evening flight, leisure trip", price: { kind: "late_checkout" }, marginPct: 95, cancellation: "Free cancellation until 10:00 on departure day" },
  { id: "UO-04", name: "Extra night", card: "Stay one more day.", group: "Room and stay", slot: "extend", product: "stay", stages: ["PA", "IS"], source: "Booking engine", fulfilment: "Booking modification", signals: "Weekend stays, events nearby, pleasant weather", price: { kind: "fixed", INR: 9000, EUR: 180, per: "stay" }, marginPct: 40, cancellation: "Same terms as the booking", outdoor: true },
  { id: "UO-05", name: "Half board", card: "Dinner every night, no planning needed.", group: "Room and stay", slot: "meals", product: "stay", stages: ["B", "PA"], source: "Rate plan supplement", fulfilment: "Rate plan change", signals: "Resorts, families, remote locations", price: { kind: "fixed", INR: 2800, EUR: 45, per: "night" }, marginPct: 45, cancellation: "Free cancellation until 24 hours before arrival" },
  { id: "UO-06", name: "Crib or extra bed", card: "A crib set up before you arrive.", group: "Room and stay", slot: "room-extras", product: "stay", stages: ["PA"], source: "Item inventory", fulfilment: "PMS and housekeeping", signals: "Infants, group bookings", price: { kind: "fixed", INR: 1200, EUR: 20, per: "night" }, marginPct: 80, cancellation: free24 },
  { id: "UO-07", name: "Parking with EV charging", card: "A reserved space near the entrance.", group: "Room and stay", slot: "parking", product: "stay", stages: ["PA", "AR"], source: "Parking capacity", fulfilment: "Parking system and front office", signals: "Arriving by car", price: { kind: "fixed", INR: 500, EUR: 15, per: "night" }, marginPct: 85, cancellation: free24 },
  { id: "UO-08", name: "Couples spa massage, 60 min", card: "An hour for the two of you, indoors.", group: "Food, wellness, occasions", slot: "spa", product: "stay", stages: ["PA", "IS"], source: "Spa system slots", fulfilment: "Spa booking", signals: "Couples, long stays, rain, wellness interest", price: { kind: "fixed", INR: 6000, EUR: 110, per: "booking" }, marginPct: 55, cancellation: free24, ageMin: 18, indoor: true, topics: ["pool", "rain", "indoor", "relax", "spa"] },
  { id: "UO-09", name: "Beachside dinner", card: "A table by the sea, set for you.", group: "Food, wellness, occasions", slot: "dining", product: "stay", stages: ["PA", "IS"], source: "Dining system", fulfilment: "Table booking with prepaid menu", signals: "Occasion, first night, couples", price: { kind: "fixed", INR: 4500, EUR: 90, per: "booking" }, marginPct: 50, cancellation: free24, outdoor: true, topics: ["dinner", "restaurant", "food"] },
  { id: "UO-10", name: "Celebration package", card: "Cake, flowers and the room dressed up.", group: "Food, wellness, occasions", slot: "celebration", product: "stay", stages: ["PA"], source: "Fixed price list", fulfilment: "Request to F&B and housekeeping, plus charge", signals: "Birthday or anniversary, honeymoon rate", price: { kind: "fixed", INR: 3500, EUR: 70, per: "booking" }, marginPct: 60, cancellation: free24 },
  { id: "UO-11", name: "Kids' club day pass", card: "Crafts, games and a pool session for the kids.", group: "Food, wellness, occasions", slot: "family", product: "stay", stages: ["PA", "IS"], source: "Outlet capacity", fulfilment: "Outlet booking", signals: "Children in party", price: { kind: "fixed", INR: 1500, EUR: 30, per: "person" }, marginPct: 70, cancellation: free24, indoor: true, topics: ["indoor", "rain", "kids", "pool"] },
  { id: "UO-12", name: "Airport transfer", card: "A driver waiting at arrivals.", group: "Transport and experiences", slot: "transfer", product: "both", stages: ["PB", "PA", "DP"], source: "Transfer supplier", fulfilment: "Booking engine", signals: "Arriving by air, no car, late arrival, rain", price: { kind: "fixed", INR: 1800, EUR: 60, per: "booking" }, marginPct: 30, cancellation: "Free cancellation until 24 hours before pickup", topics: ["airport", "taxi", "flight"] },
  { id: "UO-13", name: "Day tour", card: "A guided day out with lunch.", group: "Transport and experiences", slot: "experience", product: "both", stages: ["PB", "PA", "IS"], source: "Activity suppliers", fulfilment: "Booking engine", signals: "Destination, party, interests, weather", price: { kind: "fixed", INR: 3200, EUR: 95, per: "person" }, marginPct: 25, cancellation: free24, outdoor: true, topics: ["tour", "things to do", "sightseeing"] },
  { id: "UO-14", name: "Car hire", card: "A car for the days you want to explore.", group: "Transport and experiences", slot: "car", product: "package", stages: ["PB", "PA"], source: "Car-hire supplier", fulfilment: "Booking engine", signals: "Multi-city trip, self-drive destinations", price: { kind: "fixed", INR: 3000, EUR: 55, per: "night" }, marginPct: 15, cancellation: "Supplier terms" },
  { id: "UO-15", name: "Travel insurance", card: "Cover for medical, delays and baggage.", group: "Travel extras", slot: "insurance", product: "package", stages: ["B", "PB"], source: "Licensed insurance partner", fulfilment: "Partner policy issue", signals: "International trips; licensed markets only", price: { kind: "fixed", INR: 1900, EUR: 38, per: "person" }, marginPct: 20, cancellation: "Partner terms", legalMarkets: ["IN", "AE", "GB"] },
  { id: "UO-16", name: "Seats together", card: "Sit together on both flights.", group: "Travel extras", slot: "flight-extras", product: "package", stages: ["PB", "PA"], source: "Airline content (NDC)", fulfilment: "Airline booking", signals: "Families, long-haul", price: { kind: "fixed", INR: 900, EUR: 18, per: "person" }, marginPct: 10, cancellation: "Airline terms" },
  { id: "UO-17", name: "Romance bundle", card: "Upgrade, beachside dinner and late checkout.", group: "Bundles and return visits", slot: "bundle", product: "stay", stages: ["PA"], source: "Components' availability", fulfilment: "Each component as above", signals: "Occasion, couples", price: { kind: "bundle", components: ["UO-01", "UO-09", "UO-03"], discountPct: 18 }, marginPct: 60, cancellation: free24 },
  { id: "UO-18", name: "Return visit offer", card: "15% off your next stay.", group: "Bundles and return visits", slot: "return", product: "stay", stages: ["PS"], source: "Promo code on base rates", fulfilment: "Booking engine", signals: "High rating, repeat guest", price: { kind: "fixed", INR: 0, EUR: 0, per: "booking" }, marginPct: 100, cancellation: "Valid for 6 months" },
];

export const offerById = (id: string) => CATALOGUE.find((o) => o.id === id)!;

/* ---------- bookings ---------- */

export interface Weather {
  date: string;
  rainPct: number;
  tempC: number;
  severe?: boolean;
}

export interface UpgradeStock {
  booked: string;
  target: string;
  diffPerNight: number;
  occupancyPct: number;
  freeRooms: number;
}

export interface UpBooking {
  ref: string;
  guest: string;
  title: string;
  product: "stay" | "package";
  market: string;
  currency: "INR" | "EUR";
  taxPct: number;
  status: "confirmed" | "on_request" | "pending_payment";
  source: string;
  sourceAllowsOffers: boolean;
  bookedAt: string;
  arrive: string;
  depart: string;
  checkin: string;
  checkout: string;
  nightRate: number;
  adults: number;
  childAges: number[];
  couple: boolean;
  occasion?: string;
  ratePlan: string;
  ratePlanExcludes?: string[];
  includes: string[];
  remote?: boolean;
  international?: boolean;
  multiCity?: boolean;
  interests: string[];
  repeatGuest?: boolean;
  consent: boolean;
  transactionalAllowed: boolean;
  loyalty?: { tier: string; freeUpgrade: boolean };
  arrival: { by: "air" | "car"; flight?: string; landing?: string; stated?: string; travelMin: number };
  departure?: { flight: string; at: string; domestic: boolean };
  upgrades: UpgradeStock[];
  roomFreeNightBefore: boolean;
  disabledOffers?: string[];
  complaint?: { opened: string; resolved?: string; code: string };
  disruption?: { opened: string; resolved?: string; code: string };
  balancePastDue?: boolean;
  noOffers?: boolean;
  stop?: boolean;
  rating?: { value: number; at: string };
  history: { offer: string; response: "declined" | "ignored" | "bought"; at: string }[];
  msgsThisWeek: number;
  msgsThisStay: number;
  declinesThisStay: number;
  weather: Weather[];
  note?: string;
}

/* ---------- touchpoints (section 5.1) ---------- */

export interface Touchpoint {
  id: string;
  stage: Stage;
  label: string;
  channel: "call" | "whatsapp" | "conversation";
  standalone: boolean;
  max: number;
  at: (b: UpBooking) => string;
}

export const TOUCHPOINTS: Touchpoint[] = [
  { id: "B", stage: "B", label: "Booking call", channel: "call", standalone: false, max: 1, at: (b) => b.bookedAt },
  { id: "PB", stage: "PB", label: "Concierge outreach call", channel: "call", standalone: false, max: 3, at: (b) => addDays(b.bookedAt, 1, "11:00") },
  { id: "PA-01", stage: "PA", label: "A − 7 welcome", channel: "whatsapp", standalone: false, max: 3, at: (b) => addDays(b.arrive, -7, "10:00") },
  { id: "PA-02", stage: "PA", label: "A − 3 arrival details", channel: "whatsapp", standalone: false, max: 3, at: (b) => addDays(b.arrive, -3, "10:00") },
  { id: "PA-03", stage: "PA", label: "Pre-arrival call", channel: "call", standalone: false, max: 3, at: (b) => addDays(b.arrive, -2, "11:00") },
  { id: "UP-01", stage: "AR", label: "Arrival-day message", channel: "whatsapp", standalone: true, max: 2, at: (b) => addDays(b.arrive, 0, "09:00") },
  { id: "IS-C", stage: "IS", label: "Concierge conversation", channel: "conversation", standalone: false, max: 1, at: (b) => addDays(b.arrive, 1, "14:00") },
  { id: "UP-02", stage: "DP", label: "Evening before departure", channel: "whatsapp", standalone: true, max: 2, at: (b) => addDays(b.depart, -1, "18:00") },
  { id: "UP-04", stage: "PS", label: "Day after feedback", channel: "whatsapp", standalone: true, max: 1, at: (b) => addDays(b.depart, 1, "10:00") },
];

/* ---------- time helpers ---------- */

const H = 3600000;

export function hhmm(at: string): number {
  const [h, m] = at.slice(-5).split(":").map(Number);
  return h * 60 + m;
}

export function clock(min: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

export function daysToArrival(b: UpBooking, at: string): number {
  return Math.floor((toMs(b.arrive) - toMs(at.slice(0, 10))) / (24 * H));
}

export function nightsOf(b: UpBooking): number {
  return Math.round((toMs(b.depart) - toMs(b.arrive)) / (24 * H));
}

/* ---------- pricing (section 7.2) ---------- */

export function upgradeFactor(days: number, occupancyPct: number): { factor: number; band: string } {
  if (occupancyPct >= UP_RULES.highOccupancyPct) {
    return { factor: UP_RULES.highOccupancyFactor, band: `Target at ${occupancyPct}% occupancy (85%+)` };
  }
  const band = UP_RULES.upgradeFactors.find((f) => days >= f.minDays) ?? UP_RULES.upgradeFactors[3];
  return { factor: band.factor, band: band.label };
}

export interface Price {
  perNight?: number;
  nights?: number;
  subtotal: number;
  taxes: number;
  total: number;
  workings: string;
}

const step = (currency: string) => (currency === "INR" ? 100 : 5);

export function upgradePrice(diffPerNight: number, nights: number, days: number, occupancyPct: number, taxPct: number, currency: string): Price {
  const { factor, band } = upgradeFactor(days, occupancyPct);
  const raw = diffPerNight * factor;
  const perNight = Math.min(diffPerNight, Math.floor(raw / step(currency)) * step(currency));
  const subtotal = perNight * nights;
  const taxes = round2((subtotal * taxPct) / 100);
  return { perNight, nights, subtotal, taxes, total: round2(subtotal + taxes), workings: `${diffPerNight} × ${factor} (${band}) = ${round2(raw)}, rounded down to ${perNight} a night` };
}

export function withTax(subtotal: number, taxPct: number, workings: string, perNight?: number, nights?: number): Price {
  const taxes = round2((subtotal * taxPct) / 100);
  return { perNight, nights, subtotal, taxes, total: round2(subtotal + taxes), workings };
}

export function bundleCheck(componentsTotal: number, bundlePrice: number): { ok: boolean; max: number; discountPct: number } {
  const max = Math.floor(componentsTotal * (1 - UP_RULES.bundleMinDiscountPct / 100));
  return { ok: bundlePrice <= max, max, discountPct: round2(((componentsTotal - bundlePrice) / componentsTotal) * 100) };
}

/* ---------- flight timing (section 10.4) ---------- */

export function earlyArrival(landing: string, travelMin: number, checkin: string): { arrives: string; hoursEarly: number; offer: boolean } {
  const arrivesMin = hhmm(landing) + travelMin;
  const early = hhmm(checkin) - arrivesMin;
  return { arrives: clock(arrivesMin), hoursEarly: round2(early / 60), offer: early >= UP_RULES.earlyArrivalH * 60 };
}

export function departurePlan(flightAt: string, domestic: boolean, travelMin: number, checkout: string, nightRate: number, currency: "INR" | "EUR") {
  const buffer = domestic ? UP_RULES.airportBuffer.domestic : UP_RULES.airportBuffer.international;
  const pickupRaw = hhmm(flightAt) - buffer - travelMin;
  const pickupMin = Math.floor(pickupRaw / 15) * 15;
  const spare = pickupMin - hhmm(checkout);
  const offer = spare >= UP_RULES.lateDepartureH * 60;
  const lc = UP_RULES.lateCheckout;
  let tier: { until: string; price: number; text: string } | null = null;
  if (offer) {
    tier =
      pickupMin >= hhmm(lc.halfRateUntil)
        ? { until: lc.halfRateUntil, price: Math.round(nightRate * 0.5), text: "Until 18:00: 50% of the night's rate" }
        : { until: lc.fixedUntil, price: lc.fixedPrice[currency], text: "Until 15:00: fixed price" };
  }
  return { buffer, pickup: clock(pickupMin), spareH: round2(spare / 60), offer, tier, workings: `${flightAt.slice(-5)} − ${buffer / 60}:00 buffer − ${travelMin} min travel = ${clock(pickupMin)}` };
}

/* ---------- weather (section 10.3) ---------- */

export interface WeatherSignal {
  rain: boolean;
  heat: boolean;
  pleasant: boolean;
  severe: boolean;
  day?: Weather;
  used: boolean;
  text: string;
}

export function weatherFor(b: UpBooking, day: string, at: string): WeatherSignal {
  const w = b.weather.find((x) => x.date === day);
  const severe = b.weather.some((x) => x.severe && toMs(x.date) - toMs(at.slice(0, 10)) <= UP_RULES.forecastMaxDays * 24 * H);
  const ahead = (toMs(day) - toMs(at.slice(0, 10))) / (24 * H);
  if (!w || ahead > UP_RULES.forecastMaxDays || ahead < 0) {
    return { rain: false, heat: false, pleasant: false, severe, used: false, text: w ? `Forecast for ${day.slice(5)} is ${ahead} days ahead: not used (max ${UP_RULES.forecastMaxDays})` : "No forecast for the day" };
  }
  const rain = w.rainPct >= UP_RULES.rainPct;
  const heat = w.tempC > UP_RULES.heatC;
  const pleasant = !rain && w.tempC >= UP_RULES.comfort[0] && w.tempC <= UP_RULES.comfort[1];
  return { rain, heat, pleasant, severe, day: w, used: true, text: `${w.rainPct}% chance of rain, ${w.tempC} °C${rain ? ": rain" : heat ? ": heat" : pleasant ? ": pleasant" : ""}` };
}

/* ---------- selection (sections 6 and 7) ---------- */

export interface Weight {
  signal: string;
  weight: number;
}

export interface Selected {
  offer: Offer;
  relevance: number;
  weights: Weight[];
  price: Price;
  contribution: number;
  holdUntil: string;
  note?: string;
  channel: "read on the call" | "WhatsApp card" | "In the reply";
  speakable: string;
}

export interface Suppressed {
  offer: Offer;
  code: string;
  rule: string;
  reason: string;
}

export interface Selection {
  touchpoint: Touchpoint;
  at: string;
  blocked: { code: string; rule: string; reason: string } | null;
  notApplicable?: string;
  selected: Selected[];
  suppressed: Suppressed[];
  disposition?: string;
  weather: WeatherSignal;
  flight: { early?: ReturnType<typeof earlyArrival>; departure?: ReturnType<typeof departurePlan> };
}

const isOpen = (x: { opened: string; resolved?: string } | undefined, at: string) => !!x && toMs(x.opened) <= toMs(at) && (!x.resolved || toMs(x.resolved) > toMs(at));
const inPause = (x: { opened: string; resolved?: string } | undefined, at: string) =>
  !!x && !!x.resolved && toMs(x.resolved) <= toMs(at) && toMs(at) < toMs(x.resolved) + UP_RULES.resumeAfterH * H;

function bookingGate(b: UpBooking, tp: Touchpoint, at: string, ws: WeatherSignal): Selection["blocked"] {
  if (b.status !== "confirmed") return { code: "NOT_CONFIRMED", rule: "BR-UP-010", reason: `Booking is ${b.status.replace("_", " ")}: offers only on confirmed bookings with the payment due received.` };
  if (b.noOffers) return { code: "NO_OFFERS_FLAG", rule: "BR-UP-014", reason: "Marked “no offers”." };
  if (!b.sourceAllowsOffers) return { code: "CHANNEL_CONTRACT", rule: "BR-UP-015", reason: `Booked through ${b.source}; the contract does not allow direct offers.` };
  if (b.stop || b.declinesThisStay >= 2) return { code: "OPTED_OUT", rule: "BR-UP-019", reason: b.stop ? "Guest replied STOP: no more offers, marketing consent removed. Booking messages continue." : "Declined offers twice this stay." };
  if (isOpen(b.complaint, at)) return { code: "OPEN_COMPLAINT", rule: "BR-UP-011", reason: `Open complaint ${b.complaint!.code}: the message goes without offers.` };
  if (isOpen(b.disruption, at)) return { code: "OPEN_DISRUPTION", rule: "BR-UP-011", reason: `Open disruption case ${b.disruption!.code}: all offers suspended.` };
  if (inPause(b.complaint, at) || inPause(b.disruption, at)) {
    const x = inPause(b.complaint, at) ? b.complaint! : b.disruption!;
    return { code: "RESUME_PAUSE", rule: "BR-UP-012", reason: `${x.code} resolved ${x.resolved!.replace("T", " ")}; offers resume ${UP_RULES.resumeAfterH} h later.` };
  }
  if (b.balancePastDue) return { code: "BALANCE_PAST_DUE", rule: "BR-UP-011", reason: "Balance past due." };
  if (b.rating && b.rating.value <= 2 && toMs(at) < toMs(b.rating.at) + UP_RULES.lowRatingPauseDays * 24 * H) return { code: "LOW_RATING", rule: "BR-UP-013", reason: `Rated ${b.rating.value}: no offers for ${UP_RULES.lowRatingPauseDays} days.` };
  if (ws.severe) return { code: "SEVERE_WEATHER", rule: "BR-UP-083", reason: "Severe-weather alert: no offers, and a disruption signal goes to operations to confirm." };
  if (tp.standalone && !b.consent) return { code: "NO_MARKETING_CONSENT", rule: "BR-UP-016", reason: "Standalone offer messages need marketing consent." };
  if (!tp.standalone && !b.transactionalAllowed) return { code: "MARKET_RULES", rule: "BR-UP-017", reason: "This market does not allow offers inside booking messages without consent." };
  if (tp.stage === "PA" && b.msgsThisWeek >= UP_RULES.maxMsgsWeek) return { code: "FREQUENCY_CAP", rule: "BR-UP-027", reason: `Already ${b.msgsThisWeek} offer messages this week: the message goes without offers.` };
  if (["AR", "IS", "DP"].includes(tp.stage) && b.msgsThisStay >= UP_RULES.maxMsgsStay) return { code: "FREQUENCY_CAP", rule: "BR-UP-027", reason: `Already ${b.msgsThisStay} offer messages this stay.` };
  if (tp.id === "UP-04" && (!b.rating || b.rating.value < 4)) return { code: "RATING_NOT_HIGH", rule: "Section 5.1", reason: "Post-stay offer only after a 4–5 rating." };
  return null;
}

function windowOk(o: Offer, b: UpBooking, at: string): { ok: boolean; text: string } {
  if (o.id === "UO-01") {
    const end = `${b.arrive}T10:00`;
    return { ok: toMs(at) <= toMs(end) && toMs(at) >= toMs(addDays(b.arrive, -7, "00:00")), text: "Window A − 7 to arrival day 10:00" };
  }
  if (o.id === "UO-03") {
    const from = addDays(b.depart, -1, "16:00");
    const to = `${b.depart}T10:00`;
    return { ok: toMs(at) >= toMs(from) && toMs(at) <= toMs(to), text: "Window D − 1 16:00 to departure day 10:00" };
  }
  return { ok: true, text: "" };
}

export function relevanceOf(o: Offer, b: UpBooking, ws: WeatherSignal, early: boolean, lateDep: boolean, stage: Stage): Weight[] {
  const inStay = stage === "IS";
  const w: Weight[] = [];
  const kids = b.childAges.length > 0;
  const add = (cond: boolean | undefined, signal: string, weight: number) => {
    if (cond) w.push({ signal, weight });
  };
  switch (o.id) {
    case "UO-01":
      add(nightsOf(b) >= 3, "3+ nights", 2);
      add(b.couple, "Couple", 1);
      add(!!b.occasion, "Occasion noted", 2);
      add(!!b.loyalty, "Loyalty member", 1);
      add(kids, "Family room for the party", 1);
      break;
    case "UO-02":
      add(early, "Lands 3+ hours before check-in", 4);
      break;
    case "UO-03":
      add(lateDep, "Evening flight", 4);
      break;
    case "UO-04":
      add(ws.pleasant, "Pleasant weather (BR-UP-082)", 2);
      add(b.interests.includes("events"), "Event nearby", 2);
      break;
    case "UO-05":
      add(b.remote, "Remote resort", 2);
      add(kids, "Family", 2);
      break;
    case "UO-06":
      add(b.childAges.some((a) => a < 2), "Infant in party", 3);
      break;
    case "UO-07":
      add(b.arrival.by === "car", "Arriving by car", 3);
      break;
    case "UO-08":
      add(b.couple, "Couple", 1);
      add(nightsOf(b) >= 4, "Long stay", 1);
      add(b.interests.includes("wellness"), "Wellness interest", 2);
      add(inStay && ws.rain, "Rain this afternoon (BR-UP-082)", 2);
      add(inStay && ws.heat, "Heat (BR-UP-082)", 1);
      break;
    case "UO-09":
      add(!!b.occasion, "Occasion noted", 2);
      add(b.couple, "Couple", 1);
      break;
    case "UO-10":
      add(!!b.occasion, "Occasion noted", 4);
      break;
    case "UO-11":
      add(kids, "Children in party", 3);
      add(inStay && kids && ws.rain, "Rain: indoor activity (BR-UP-082)", 2);
      break;
    case "UO-12":
      add(b.arrival.by === "air", "Arriving by air", 3);
      add(!inStay && ws.rain, "Rain on the travel day (BR-UP-082)", 2);
      break;
    case "UO-13":
      add(b.interests.includes("sightseeing"), "Sightseeing interest", 2);
      add(ws.pleasant, "Pleasant weather (BR-UP-082)", 2);
      add(b.product === "package", "Destination near the trip", 1);
      break;
    case "UO-14":
      add(b.multiCity, "Multi-city trip", 3);
      break;
    case "UO-15":
      add(b.international, "International trip", 3);
      break;
    case "UO-16":
      add(b.adults + b.childAges.length >= 2, "Travelling together", 2);
      add(kids, "Family: seats together", 2);
      break;
    case "UO-17":
      add(!!b.occasion, "Occasion noted", 4);
      add(b.couple, "Couple", 1);
      break;
    case "UO-18":
      add((b.rating?.value ?? 0) >= 4, "Rated 4–5", 3);
      add(b.repeatGuest, "Repeat guest", 1);
      break;
  }
  add(b.history.some((h) => h.response === "bought" && offerById(h.offer).slot === o.slot && h.offer !== o.id), "Bought similar before", 2);
  return w;
}

function priceOf(o: Offer, b: UpBooking, at: string, upgrade: UpgradeStock | undefined, lateTier: { until: string; price: number } | null): Price {
  const nights = nightsOf(b);
  const party = b.adults + b.childAges.length;
  if (o.price.kind === "upgrade") {
    return upgradePrice(upgrade!.diffPerNight, nights, daysToArrival(b, at), upgrade!.occupancyPct, b.taxPct, b.currency);
  }
  if (o.price.kind === "late_checkout") {
    const price = lateTier?.price ?? UP_RULES.lateCheckout.fixedPrice[b.currency];
    return withTax(price, b.taxPct, `Until ${lateTier?.until ?? UP_RULES.lateCheckout.fixedUntil} (BR-UP-050)`);
  }
  if (o.price.kind === "bundle") {
    const comps = o.price.components.map((id) => priceOf(offerById(id), b, at, upgrade, lateTier).subtotal);
    const sum = comps.reduce((s, x) => s + x, 0);
    const bundle = Math.floor((sum * (1 - o.price.discountPct / 100)) / step(b.currency)) * step(b.currency);
    return withTax(bundle, b.taxPct, `Components ${sum} − ${o.price.discountPct}% = ${bundle} (at least ${UP_RULES.bundleMinDiscountPct}% off, BR-UP-048)`);
  }
  const unit = o.price[b.currency];
  const qty = o.price.per === "night" ? nights : o.price.per === "person" ? party : 1;
  const unitText = o.price.per === "night" ? `${unit} × ${nights} nights` : o.price.per === "person" ? `${unit} × ${party} people` : `${unit}`;
  return withTax(unit * qty, b.taxPct, `${unitText}, from the outlet at the moment of showing (BR-UP-051)`, o.price.per === "night" ? unit : undefined, o.price.per === "night" ? nights : undefined);
}

export interface Topic {
  text: string;
  topics: string[];
  negative: boolean;
  requesterAge?: number;
}

export function select(b: UpBooking, tp: Touchpoint, opts: { topic?: Topic } = {}): Selection {
  const at = tp.at(b);
  const dayFor = tp.stage === "DP" ? b.depart : tp.stage === "IS" ? addDays(b.arrive, 1).slice(0, 10) : b.arrive;
  const ws = weatherFor(b, dayFor, at);
  const flight: Selection["flight"] = {};
  const landing = b.arrival.landing ?? (b.arrival.stated ? `${b.arrive}T${b.arrival.stated}` : undefined);
  if (landing) {
    flight.early = earlyArrival(landing, b.arrival.landing ? b.arrival.travelMin : 0, b.checkin);
  }
  if (b.departure) {
    flight.departure = departurePlan(b.departure.at, b.departure.domestic, b.arrival.travelMin, b.checkout, b.nightRate, b.currency);
  }
  const base: Selection = { touchpoint: tp, at, blocked: null, selected: [], suppressed: [], weather: ws, flight };

  if (tp.stage !== "B" && toMs(at) < toMs(b.bookedAt)) {
    return { ...base, notApplicable: "Booked after this touchpoint." };
  }
  if (tp.stage === "IS" && toMs(at) >= toMs(`${b.depart}T${b.checkout}`)) {
    return { ...base, notApplicable: "The stay ends before this moment." };
  }
  const blocked = bookingGate(b, tp, at, ws);
  if (blocked) {
    return { ...base, blocked, disposition: blocked.code === "NO_MARKETING_CONSENT" || tp.standalone ? "Not sent" : "Sent without offers" };
  }
  if (tp.channel === "conversation" && opts.topic?.negative) {
    return { ...base, blocked: { code: "NOT_OFFERED_MOOD", rule: "BR-UP-018", reason: "Guest's mood is negative: no offer is made." }, disposition: "NOT_OFFERED_MOOD" };
  }

  const candidates = CATALOGUE.filter((o) => o.stages.includes(tp.stage) && (o.product === "both" || o.product === b.product));
  const suppressed: Suppressed[] = [];
  const scored: Selected[] = [];
  const kids = b.childAges.length > 0;
  const freeUpgrade = b.loyalty?.freeUpgrade ? b.upgrades[0] : undefined;
  const paidUpgrade = freeUpgrade ? b.upgrades[1] : b.upgrades[0];
  const early = !!flight.early?.offer;
  const lateTier = flight.departure?.tier ?? null;
  const lateDep = !!flight.departure?.offer;

  for (const o of candidates) {
    const sup = (code: string, rule: string, reason: string) => suppressed.push({ offer: o, code, rule, reason });
    if (b.disabledOffers?.includes(o.id)) {
      sup("DISABLED", "BR-UP-000", "Switched off at this property.");
      continue;
    }
    const win = windowOk(o, b, at);
    if (!win.ok) {
      sup("OUTSIDE_WINDOW", "BR-UP-020", win.text);
      continue;
    }
    if (b.includes.includes(o.id) || b.history.some((h) => h.offer === o.id && h.response === "bought")) {
      sup(b.includes.includes(o.id) ? "ALREADY_INCLUDED" : "ALREADY_BOUGHT", "BR-UP-023", b.includes.includes(o.id) ? `Already in the rate (${b.ratePlan}).` : "Already bought.");
      continue;
    }
    if (b.ratePlanExcludes?.includes(o.id)) {
      sup("RATE_PLAN", "BR-UP-026", `${b.ratePlan} excludes this offer.`);
      continue;
    }
    if (o.id === "UO-11" && !kids) {
      sup("PARTY_FIT", "BR-UP-022", "No children in the party.");
      continue;
    }
    if (o.ageMin && opts.topic?.requesterAge !== undefined && opts.topic.requesterAge < o.ageMin) {
      sup("AGE_LIMIT", "BR-UP-022", `Minimum age ${o.ageMin}; the guest asking is ${opts.topic.requesterAge}. An adult has to book it.`);
      continue;
    }
    if (o.legalMarkets && !o.legalMarkets.includes(b.market)) {
      sup("LEGAL", "BR-UP-028", `No licensed partner in market ${b.market}.`);
      continue;
    }
    if (tp.channel === "conversation" && !(o.topics ?? []).some((t) => opts.topic?.topics.includes(t))) {
      sup("NOT_RELATED", "BR-UP-018", "Not related to what the guest asked.");
      continue;
    }
    if (o.id === "UO-01" || o.id === "UO-17") {
      if (!paidUpgrade) {
        sup("NO_HIGHER_ROOM", "BR-UP-024", "No paid upgrade above the loyalty upgrade.");
        continue;
      }
      if (paidUpgrade.freeRooms <= UP_RULES.protectRooms) {
        sup("NO_AVAILABILITY", "BR-UP-021", `${paidUpgrade.target}: ${paidUpgrade.freeRooms} free, ${UP_RULES.protectRooms} protected.`);
        continue;
      }
    }
    if (o.id === "UO-02") {
      if (!early) {
        sup("FLIGHT_TIMING", "BR-UP-085", flight.early ? `Arrives ${flight.early.arrives}, ${flight.early.hoursEarly} h before check-in (needs ${UP_RULES.earlyArrivalH} h).` : "No arrival time.");
        continue;
      }
    }
    if (o.id === "UO-03" && !lateDep) {
      sup("FLIGHT_TIMING", "BR-UP-086", flight.departure ? `Pickup ${flight.departure.pickup} is only ${flight.departure.spareH} h after checkout.` : "No departure flight.");
      continue;
    }
    if (o.id === "UO-04" && b.departure) {
      sup("FLIGHT_BOOKED", "Section 10.4", "Return flight already booked.");
      continue;
    }
    if (o.id === "UO-12" && b.includes.includes("transfer")) {
      sup("ALREADY_INCLUDED", "BR-UP-023", "Transfer is in the package.");
      continue;
    }
    const cool = b.history.find((h) => h.offer === o.id && (h.response === "declined" || h.response === "ignored") && toMs(h.at) <= toMs(at) && toMs(at) < toMs(h.at) + UP_RULES.declineCooloffDays * 24 * H);
    if (cool) {
      sup("COOL_OFF", "BR-UP-029", `${cool.response === "ignored" ? "Shown twice with no reply" : "Declined"} on ${fmtDate(cool.at)}; ${UP_RULES.declineCooloffDays}-day cool-off.`);
      continue;
    }
    const weights = relevanceOf(o, b, ws, early, lateDep, tp.stage);
    const relevance = weights.reduce((s, x) => s + x.weight, 0);
    if (relevance < UP_RULES.minScore) {
      sup("LOW_RELEVANCE", "BR-UP-044", `Relevance ${relevance}, minimum ${UP_RULES.minScore}.`);
      continue;
    }
    const price = priceOf(o, b, at, paidUpgrade, lateTier);
    const contribution = round2((price.subtotal * o.marginPct) / 100);
    let note: string | undefined;
    if (o.id === "UO-01") {
      note = `${paidUpgrade!.booked} → ${paidUpgrade!.target}. ${price.workings}.${freeUpgrade ? ` ${b.loyalty!.tier} tier: free upgrade to ${freeUpgrade.target} applied; this offer is the next category up (BR-UP-024).` : ""}`;
    } else if (o.id === "UO-02") {
      note = `Reaches the hotel at ${flight.early!.arrives}, ${flight.early!.hoursEarly} h before check-in. ${b.roomFreeNightBefore ? "Room is free the night before: guaranteed." : "Room is not free the night before: sold as a request, charged only when delivered (BR-UP-063)."}`;
    } else if (o.id === "UO-03") {
      note = `Pickup ${flight.departure!.pickup} (${flight.departure!.workings}). ${lateTier!.text}.`;
    } else if (o.id === "UO-17") {
      note = `${price.workings}.${freeUpgrade ? ` Upgrade part is ${paidUpgrade!.target}: the ${b.loyalty!.tier} tier's free upgrade to ${freeUpgrade.target} is applied first (BR-UP-024).` : ""}`;
    } else if (o.id === "UO-12" && flight.departure && tp.stage === "DP") {
      note = `Departure pickup ${flight.departure.pickup} (BR-UP-087).`;
    } else {
      note = price.workings;
    }
    scored.push({
      offer: o,
      relevance,
      weights,
      price,
      contribution,
      holdUntil: fromMs(toMs(at) + UP_RULES.priceHoldH * H),
      note,
      channel: tp.channel === "call" ? "read on the call" : tp.channel === "conversation" ? "In the reply" : "WhatsApp card",
      speakable: "",
    });
  }

  scored.sort((x, y) => y.relevance * y.contribution - x.relevance * x.contribution || x.price.total - y.price.total);

  const chosen: Selected[] = [];
  const slots = new Set<string>();
  const replaced = new Set<string>();
  for (const s of scored) {
    if (s.offer.price.kind === "bundle" && chosen.length < tp.max) {
      s.offer.price.components.forEach((c) => replaced.add(c));
    }
  }
  for (const s of scored) {
    if (replaced.has(s.offer.id) && scored.some((x) => x.offer.price.kind === "bundle")) {
      suppressed.push({ offer: s.offer, code: "IN_BUNDLE", rule: "BR-UP-042", reason: "The bundle already includes it." });
      continue;
    }
    if (slots.has(s.offer.slot)) {
      suppressed.push({ offer: s.offer, code: "SAME_CATEGORY", rule: "BR-UP-042", reason: "One offer per category per touchpoint." });
      continue;
    }
    if (chosen.length >= tp.max) {
      suppressed.push({ offer: s.offer, code: "OVER_LIMIT", rule: "BR-UP-043", reason: `Touchpoint shows at most ${tp.max}; ranked lower (relevance ${s.relevance}).` });
      continue;
    }
    slots.add(s.offer.slot);
    chosen.push(s);
  }
  chosen.forEach((s, i) => {
    if (tp.channel === "call" && i >= UP_RULES.maxOffersPerCall) {
      s.channel = "WhatsApp card";
      s.note = `${s.note ?? ""} Third offer: sent on WhatsApp only, never read on the call (BR-UP-030).`.trim();
    }
    s.speakable = speak(s, b);
  });
  return { ...base, selected: chosen, suppressed };
}

export function speak(s: Selected, b: UpBooking): string {
  const cur = b.currency === "INR" ? "rupees" : "euros";
  const n = (x: number) => x.toLocaleString(b.currency === "INR" ? "en-IN" : "en-GB", { maximumFractionDigits: 2 });
  if (s.price.total === 0) {
    return `${s.offer.name}: ${s.offer.card}`;
  }
  return s.price.perNight && s.price.nights
    ? `${s.offer.name}, ${n(s.price.perNight)} ${cur} a night, ${n(s.price.total)} ${cur} in total including taxes. ${s.offer.cancellation}.`
    : `${s.offer.name}, ${n(s.price.total)} ${cur} including taxes. ${s.offer.cancellation}.`;
}
