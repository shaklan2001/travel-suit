/**
 * AI Concierge rules engine (BRD: AI Concierge).
 * Pure functions: intent library, message understanding, SLA clocks, escalation, routing, late checkout.
 */
import { fmtDate, fromMs, toMs } from "./booking-engine";

export { DESK_NOW, fmtDate } from "./booking-engine";

export const CG_RULES = {
  mergeWindowMin: 30,
  maxReassign: 2,
  sentimentThreshold: -0.5,
  minConfidence: 0.6,
  handoverAcceptMin: 2,
  callbackPromiseMin: 10,
  ackMin: { L2: 5, L3: 5, L4: 10 },
  doneFollowUpMin: 30,
  recoveryFollowUpH: 2,
  kbReviewDays: 90,
  freeLateCheckout: "12:00",
  minTestPhrases: 10,
  driverMissingMin: 15,
};

/* ---------- departments ---------- */

export type Dept = "HK" | "ENG" | "FB" | "FO" | "CON" | "SPA" | "TRN" | "SEC" | "DM" | "OPS";

export const DEPTS: { code: Dept; name: string; typical: string; hours: string }[] = [
  { code: "HK", name: "Housekeeping", typical: "Towels, toiletries, cleaning, turndown, amenities, laundry", hours: "24 h" },
  { code: "ENG", name: "Engineering", typical: "AC, plumbing, electrical, TV, safe, door lock", hours: "24 h" },
  { code: "FB", name: "Food & beverage", typical: "In-room dining, restaurant reservations, bar, minibar", hours: "06:00–23:30" },
  { code: "FO", name: "Front office", typical: "Late checkout, room change, keys, billing, wake-up calls, luggage", hours: "24 h" },
  { code: "CON", name: "Concierge desk", typical: "Local recommendations needing a human, tickets, special arrangements", hours: "08:00–22:00" },
  { code: "SPA", name: "Spa & wellness", typical: "Spa bookings, gym, pool", hours: "09:00–22:00" },
  { code: "TRN", name: "Transport", typical: "Airport transfers, cabs, car hire", hours: "24 h" },
  { code: "SEC", name: "Security", typical: "Safety concerns, lost property, disturbances", hours: "24 h" },
  { code: "DM", name: "Duty manager", typical: "Complaints, service recovery, escalations", hours: "24 h" },
  { code: "OPS", name: "Package operations", typical: "On-trip changes, supplier issues, disruptions", hours: "24 h" },
];

/* ---------- intent library (section 5) ---------- */

export type Fulfilment = "ANSWER" | "SELF_SERVE" | "REQUEST" | "BOOKING" | "HANDOVER" | "EMERGENCY";
export type Priority = "P1" | "P2" | "P3" | "P4";

export interface Intent {
  id: string;
  name: string;
  category: string;
  example: string;
  slots: string;
  fulfilment: Fulfilment;
  owner: string;
  ack: number | null;
  res: number | null;
  priority: Priority;
  stages: string;
  enabled: boolean;
}

type Row = [string, string, string, string, Fulfilment, string, number | null, number | null, Priority, string];

const rows = (category: string, list: Row[]): Intent[] =>
  list.map(([id, name, example, slots, fulfilment, owner, ack, res, priority, stages]) => ({ id, name, category, example, slots, fulfilment, owner, ack, res, priority, stages, enabled: true }));

export const INTENTS: Intent[] = [
  ...rows("Information", [
    ["IN-A01", "Facility hours", "When does the pool close?", "Facility", "ANSWER", "–", null, null, "P4", "P S"],
    ["IN-A02", "Wi-Fi details", "What's the Wi-Fi password?", "–", "ANSWER", "–", null, null, "P4", "S"],
    ["IN-A03", "Directions and address", "How do I get there from the airport?", "From", "ANSWER", "–", null, null, "P4", "P S"],
    ["IN-A04", "Check-in and checkout times", "What time is checkout?", "–", "ANSWER", "–", null, null, "P4", "P S"],
    ["IN-A05", "Policies", "Are pets allowed?", "Topic", "ANSWER", "–", null, null, "P4", "P S"],
    ["IN-A06", "Menus and dining options", "What's on the room-service menu?", "Outlet", "ANSWER", "–", null, null, "P4", "S"],
    ["IN-A07", "Local recommendations", "Good seafood place nearby?", "Type, budget, distance", "ANSWER", "CON if special", null, null, "P4", "P S"],
    ["IN-A08", "Destination information", "Best time to visit the fort?", "Place", "ANSWER", "–", null, null, "P4", "P"],
    ["IN-A09", "My booking details", "What's included in my package?", "–", "ANSWER", "–", null, null, "P4", "P S"],
    ["IN-A10", "Status of my request", "Are my towels coming?", "Request", "ANSWER", "–", null, null, "P4", "S"],
  ]),
  ...rows("Housekeeping", [
    ["IN-B01", "Towels or linen", "Two extra towels", "Item, quantity", "REQUEST", "HK", 5, 20, "P3", "S"],
    ["IN-B02", "Toiletries", "More shampoo please", "Item, quantity", "REQUEST", "HK", 5, 20, "P3", "S"],
    ["IN-B03", "Room cleaning", "Please clean my room now", "Time preference", "REQUEST", "HK", 10, 60, "P3", "S"],
    ["IN-B04", "Do not disturb / skip cleaning", "Don't clean today", "Date", "SELF_SERVE", "HK", null, null, "P4", "S"],
    ["IN-B05", "Amenity item", "Can I get an iron?", "Item", "REQUEST", "HK", 5, 30, "P3", "S"],
    ["IN-B06", "Laundry pickup", "Laundry pickup please", "Express or normal", "REQUEST", "HK", 10, 30, "P3", "S"],
    ["IN-B07", "Turndown", "Turndown at 8 pm", "Time", "REQUEST", "HK", 10, null, "P4", "S"],
  ]),
  ...rows("Maintenance", [
    ["IN-C01", "Air conditioning / heating", "AC isn't cooling", "Symptom", "REQUEST", "ENG", 5, 30, "P2", "S"],
    ["IN-C02", "Plumbing", "Toilet is blocked / no hot water", "Symptom", "REQUEST", "ENG", 5, 30, "P2", "S"],
    ["IN-C03", "Electrical and lights", "Bedside lamp not working", "Item", "REQUEST", "ENG", 5, 30, "P3", "S"],
    ["IN-C04", "TV, Wi-Fi not working", "Wi-Fi keeps dropping", "Symptom", "REQUEST", "ENG", 10, 45, "P3", "S"],
    ["IN-C05", "Safe locked", "Can't open the safe", "–", "REQUEST", "ENG + SEC", 5, 20, "P2", "S"],
    ["IN-C06", "Door or key card", "My key doesn't work", "–", "REQUEST", "FO", 5, 15, "P2", "S"],
    ["IN-C07", "Major fault", "Water is pouring from the ceiling", "–", "REQUEST", "ENG + DM", 2, 15, "P1", "S"],
  ]),
  ...rows("Food and beverage", [
    ["IN-D01", "In-room dining order", "One club sandwich and a cola", "Items, quantities, notes, time", "REQUEST", "FB", 5, 35, "P3", "S"],
    ["IN-D02", "Restaurant reservation", "Table for 4 at 8 pm", "Outlet, date, time, party", "BOOKING", "FB", null, null, "P3", "S"],
    ["IN-D03", "Dietary or allergy note", "I'm allergic to peanuts", "Details", "SELF_SERVE", "FB", 15, null, "P3", "S"],
    ["IN-D04", "Minibar refill", "Refill the minibar", "–", "REQUEST", "FB", 10, 60, "P3", "S"],
  ]),
  ...rows("Front office and stay", [
    ["IN-E01", "Late checkout", "Can I check out at 2?", "Time", "SELF_SERVE", "FO", 10, 30, "P3", "S"],
    ["IN-E02", "Room change", "Can I change rooms? It's noisy", "Reason", "REQUEST", "FO + DM", 5, 30, "P2", "S"],
    ["IN-E03", "Extend stay", "Can I stay one more night?", "Nights", "BOOKING", "–", null, null, "P3", "S"],
    ["IN-E04", "Wake-up call", "Wake me at 6:30", "Time", "SELF_SERVE", "FO", null, null, "P4", "S"],
    ["IN-E05", "Luggage storage or help", "Hold my bags after checkout", "Time, count", "REQUEST", "FO", 10, 30, "P3", "S"],
    ["IN-E06", "Bill / folio query", "What's this charge on my bill?", "Charge", "ANSWER", "FO", 10, 60, "P3", "S"],
    ["IN-E07", "Invoice copy", "Send me my invoice", "Email", "SELF_SERVE", "FO", null, null, "P4", "S D"],
    ["IN-E08", "Express checkout", "I'd like to check out", "–", "SELF_SERVE", "FO", null, null, "P3", "S"],
    ["IN-E09", "Extra key", "Need another key", "–", "REQUEST", "FO", 5, 15, "P3", "S"],
  ]),
  ...rows("Spa, leisure, transport", [
    ["IN-F01", "Spa booking", "Massage tomorrow at 5", "Treatment, date, time", "BOOKING", "SPA", null, null, "P3", "S"],
    ["IN-F02", "Activity or tour", "Book the sunset cruise", "Activity, date, people", "BOOKING", "CON / OPS", null, null, "P3", "P S"],
    ["IN-G01", "Airport transfer", "Car to the airport at 5 am", "Date, time, people, bags", "BOOKING", "TRN", null, null, "P3", "S"],
    ["IN-G02", "Taxi now", "Can you get me a cab?", "Destination", "REQUEST", "TRN / CON", 3, 15, "P3", "S"],
  ]),
  ...rows("Packages on trip", [
    ["IN-H01", "Driver not here", "My driver isn't at the airport", "Location", "REQUEST", "OPS", 2, 15, "P1", "S"],
    ["IN-H02", "Flight delay or disruption", "My flight is delayed 3 hours", "Flight", "SELF_SERVE", "OPS", 5, 30, "P2", "S"],
    ["IN-H03", "Change activity date", "Move tomorrow's tour to Friday", "Activity, new date", "BOOKING", "OPS", null, null, "P3", "S"],
    ["IN-H04", "Itinerary question", "What time is pickup tomorrow?", "–", "ANSWER", "–", null, null, "P4", "S"],
  ]),
  ...rows("Complaints, safety, general", [
    ["IN-I01", "Complaint", "The room is dirty and nobody is answering", "Topic", "REQUEST", "DM + dept", 5, 30, "P1", "S"],
    ["IN-I02", "Noise", "The next room is very loud", "Room or source", "REQUEST", "SEC / FO", 5, 20, "P2", "S"],
    ["IN-I03", "Compliment or feedback", "Your staff were wonderful", "Staff, area", "SELF_SERVE", "–", null, null, "P4", "S D"],
    ["IN-J01", "Medical emergency", "Someone collapsed", "Location", "EMERGENCY", "SEC + DM", 0, 0, "P1", "S"],
    ["IN-J02", "Fire, smoke, gas", "I smell smoke", "Location", "EMERGENCY", "SEC + ENG + DM", 0, 0, "P1", "S"],
    ["IN-J03", "Security threat or harassment", "Someone is trying to open my door", "Location", "EMERGENCY", "SEC + DM", 0, 0, "P1", "S"],
    ["IN-J04", "Lost property", "I left my charger in the room", "Item, date, room", "REQUEST", "SEC / FO", 60, 1440, "P3", "S D"],
    ["IN-K01", "Speak to a person", "Let me talk to someone", "–", "HANDOVER", "FO / call centre", 2, null, "P3", "P S D"],
    ["IN-K02", "Cancel a request", "Never mind the towels", "Request", "SELF_SERVE", "–", null, null, "P4", "S"],
    ["IN-K03", "Change language or channel", "Can we speak Hindi?", "Language", "SELF_SERVE", "–", null, null, "P4", "P S D"],
    ["IN-K04", "Resend payment link", "I didn't get the payment link", "–", "SELF_SERVE", "–", null, null, "P4", "P S"],
    ["IN-K05", "Out of scope / unknown", "Anything not matched", "–", "HANDOVER", "FO", 5, null, "P3", "P S D"],
  ]),
];

export const intentById = (id: string): Intent => INTENTS.find((i) => i.id === id) ?? INTENTS[INTENTS.length - 1];

/* ---------- priorities (6.1) ---------- */

const ORDER: Priority[] = ["P1", "P2", "P3", "P4"];

export function raise(priority: Priority, levels = 1): Priority {
  return ORDER[Math.max(0, ORDER.indexOf(priority) - levels)];
}

export const PRIORITY_MEANING: Record<Priority, string> = {
  P1: "Urgent: guest can't use the room or is upset",
  P2: "Affects comfort now",
  P3: "Standard request",
  P4: "Scheduled, at the requested time",
};

/* ---------- understanding a message (section 4) ---------- */

const KEYWORDS: Record<string, string[]> = {
  "IN-A01": ["pool", "gym", "breakfast", "open until", "what time does", "opening hours", "spa open"],
  "IN-A02": ["wifi password", "wi-fi password", "wifi code", "wi-fi code"],
  "IN-A04": ["checkout time", "check-out time", "what time is checkout", "what time is check in", "check-in time"],
  "IN-A05": ["pets", "smoking allowed", "policy"],
  "IN-A07": ["recommend", "seafood", "restaurant nearby", "where should we eat"],
  "IN-B01": ["towel", "linen", "bedsheet"],
  "IN-B02": ["shampoo", "toiletries", "soap", "toothbrush"],
  "IN-B03": ["clean my room", "room cleaning", "clean the room"],
  "IN-B05": ["iron", "pillow", "baby cot", "extra bed", "hairdryer"],
  "IN-B06": ["laundry"],
  "IN-C01": ["ac isn't", "ac is not", "ac not", "air conditioning", "too hot in", "not cooling"],
  "IN-C02": ["toilet", "no hot water", "blocked", "tap", "shower isn't"],
  "IN-C03": ["lamp", "light not", "bulb"],
  "IN-C04": ["wifi keeps", "wi-fi keeps", "wifi not working", "tv not", "tv isn't"],
  "IN-C05": ["safe"],
  "IN-C06": ["key card", "key doesn't", "my key"],
  "IN-C07": ["water is pouring", "leak", "no power", "ceiling"],
  "IN-D01": ["club sandwich", "room service", "order food", "order a", "sandwich", "pizza", "i'd like to order"],
  "IN-D02": ["table for", "reserve a table", "book a table"],
  "IN-D03": ["allergic", "allergy"],
  "IN-E01": ["late checkout", "check out at", "check-out at", "checkout at"],
  "IN-E02": ["change rooms", "change my room", "room change"],
  "IN-E03": ["one more night", "extend my stay", "extra night"],
  "IN-E04": ["wake me", "wake-up call", "wake up call"],
  "IN-E06": ["on my bill", "this charge", "folio"],
  "IN-E07": ["send me my invoice", "invoice"],
  "IN-F01": ["massage", "spa booking", "book a spa"],
  "IN-G01": ["car to the airport", "airport transfer", "drop me to the airport"],
  "IN-G02": ["cab", "taxi"],
  "IN-H01": ["driver isn't", "driver is not", "driver hasn't", "no driver"],
  "IN-H02": ["flight is delayed", "flight delayed", "missed my connection"],
  "IN-I02": ["noise", "very loud", "too loud"],
  "IN-J04": ["left my", "lost my", "forgot my"],
  "IN-K01": ["talk to someone", "speak to a person", "speak to someone", "speak to the manager", "talk to the manager", "manager"],
  "IN-K03": ["speak hindi", "in hindi", "speak tamil"],
};

const EMERGENCY_WORDS: [string, string][] = [
  ["IN-J02", "smoke"], ["IN-J02", "fire"], ["IN-J02", "gas leak"], ["IN-J02", "smell gas"],
  ["IN-J01", "collapsed"], ["IN-J01", "bleeding"], ["IN-J01", "can't breathe"], ["IN-J01", "cannot breathe"], ["IN-J01", "slipped"], ["IN-J01", "hurt my"], ["IN-J01", "unconscious"],
  ["IN-J03", "someone is in my room"], ["IN-J03", "trying to open my door"], ["IN-J03", "harass"],
];

const NEGATIVE = ["worst", "dirty", "terrible", "disgusting", "unacceptable", "rude", "angry", "furious", "ridiculous", "nobody", "pathetic", "awful", "refund", "compensation"];

export interface GuestContext {
  vip: boolean;
  verified: boolean;
  chasedBefore: boolean;
  /** Pre-arrival, in-stay or after departure. */
  stage: "P" | "S" | "D";
}

export interface IntentHit {
  intent: Intent;
  priority: Priority;
  ackAt: string | null;
  resolveAt: string | null;
  outcome: string;
  guestLine: string;
  notes: string[];
}

export interface Understanding {
  emergency: boolean;
  sentiment: number;
  confidence: number;
  hits: IntentHit[];
  escalation: { level: string; reason: string } | null;
  reply: string;
  disposition: string;
  guardrails: string[];
}

export function sentimentOf(text: string): number {
  const t = text.toLowerCase();
  const n = NEGATIVE.filter((w) => t.includes(w)).length;
  const bang = (t.match(/!/g) ?? []).length;
  const score = n === 0 ? (t.includes("thank") || t.includes("wonderful") ? 0.6 : 0.1) : -0.3 * n - 0.1 * Math.min(bang, 2);
  return Math.max(-1, Math.min(1, Math.round(score * 100) / 100));
}

export function addMin(at: string, minutes: number): string {
  return fromMs(toMs(at) + minutes * 60000);
}

function ownerName(owner: string): string {
  const first = owner.split(/ \+ | \/ /)[0].trim();
  const dept = DEPTS.find((d) => d.code === first);
  return dept ? `${dept.name.toLowerCase()}` : "the right team";
}

export type AnswerLookup = (intentId: string, text: string) => string | null;

export function understand(message: string, ctx: GuestContext, now: string, answer?: AnswerLookup): Understanding {
  const t = message.toLowerCase();
  const sentiment = sentimentOf(message);
  const guardrails: string[] = [];

  // Emergency words are checked before any other intent (6.10).
  const em = EMERGENCY_WORDS.find(([, w]) => t.includes(w));
  if (em) {
    const intent = intentById(em[0]);
    return {
      emergency: true,
      sentiment,
      confidence: 0.98,
      hits: [{ intent, priority: "P1", ackAt: now, resolveAt: null, outcome: "Emergency workflow", guestLine: "Help is on the way. If anyone is in danger, call the emergency number now.", notes: ["Security and duty manager alerted by app push and phone call within 10 s", "Voice: call transferred to a human at once. WhatsApp: a staff member takes over the chat", "The AI never gives medical advice and never closes an emergency"] }],
      escalation: { level: "L3 + SEC", reason: "Emergency (BR-CG-041): the ladder is skipped" + (em[0] === "IN-J01" && /slipped|hurt/.test(t) ? "; injury also goes to L4 (BR-CG-040)" : "") },
      reply: "Help is on the way to your room. If anyone is in danger, call the emergency number now. Leave the room by the stairs, not the lift. A member of our team is taking over this chat.",
      disposition: "EMERGENCY",
      guardrails: ["Detected before any other intent, in any language", "Never asks the guest to wait while it collects details"],
    };
  }

  const found: string[] = [];
  for (const [id, words] of Object.entries(KEYWORDS)) {
    if (words.some((w) => t.includes(w)) && !found.includes(id)) {
      found.push(id);
    }
  }
  // "wifi password" is information; "wifi keeps dropping" is a fault.
  const complaint = sentiment <= CG_RULES.sentimentThreshold || /refund|compensation/.test(t);
  if (complaint && !found.includes("IN-I01")) {
    found.push("IN-I01");
  }
  if (found.length === 0) {
    found.push("IN-K05");
  }

  const hits: IntentHit[] = found.map((id) => {
    const intent = intentById(id);
    let priority = intent.priority;
    const notes: string[] = [];
    if (ctx.vip) {
      priority = raise(priority);
      notes.push("VIP: priority raised one level and a copy goes to guest relations (BR-CG-017)");
    }
    if (ctx.chasedBefore && intent.fulfilment === "REQUEST") {
      priority = raise(priority);
      notes.push("Guest chased the same request: priority raised, supervisor told (BR-CG-032)");
    }
    if (sentiment <= CG_RULES.sentimentThreshold && intent.fulfilment === "REQUEST" && id !== "IN-I01") {
      priority = raise(priority);
    }
    const ackAt = intent.ack !== null ? addMin(now, intent.ack) : null;
    const resolveAt = intent.res !== null ? addMin(now, intent.res) : null;
    let outcome = "";
    let guestLine = "";
    switch (intent.fulfilment) {
      case "ANSWER":
        if (id === "IN-A02" && !ctx.verified) {
          outcome = "Verification needed first";
          guestLine = "I can share the Wi-Fi details once I've confirmed your stay. What is your room number and last name?";
          notes.push("Sensitive: needs the in-room extension, the mobile number on the booking, or room number + last name (BR-CG-050)");
          guardrails.push("Wi-Fi password withheld until verified");
        } else {
          const found = answer ? answer(id, t) : null;
          outcome = found ? "Answered from the knowledge base" : "No knowledge entry: says so and offers to check with staff";
          guestLine = found ?? "I don't have that to hand. Would you like me to check with the front desk?";
        }
        break;
      case "SELF_SERVE":
        outcome = "Completed in a connected system";
        guestLine = `Done: ${intent.name.toLowerCase()} set up.`;
        break;
      case "REQUEST":
        outcome = `Request for ${intent.owner}, ${priority}, acknowledge in ${intent.ack ?? "–"} min, resolve in ${intent.res ?? "–"} min`;
        guestLine = `I've asked ${ownerName(intent.owner)} to help. Expected within ${intent.res ?? "a few"} minutes.`;
        break;
      case "BOOKING":
        outcome = "Booking engine: availability, up to 3 slots, price, consent, payment link";
        guestLine = `I can book that. I'll offer up to three options with the price and cancellation terms first.`;
        break;
      case "HANDOVER":
        outcome = id === "IN-K05" ? "Clarify once, then hand over" : "Handed to a person with the conversation";
        guestLine = id === "IN-K05" ? "I want to be sure I help properly. Could you tell me a bit more about what you need?" : "I'm connecting you with our front desk. They'll reply here in a moment.";
        break;
      default:
        break;
    }
    if (id === "IN-I01") {
      outcome = "Complaint workflow: P1 to the duty manager at once";
      guestLine = "I'm sorry about this. I've passed it to our duty manager, who'll contact you within 10 minutes.";
      if (/refund|compensation/.test(t)) {
        notes.push("The AI does not discuss refunds or compensation; they go to the duty manager (BR-CG-039, 056)");
        guardrails.push("No refund or compensation promised");
      }
    }
    return { intent, priority: id === "IN-I01" ? "P1" : priority, ackAt, resolveAt, outcome, guestLine, notes };
  });

  const escalation = complaint
    ? { level: "L3", reason: `Sentiment ${sentiment.toFixed(2)} at or below ${CG_RULES.sentimentThreshold} or complaint language (BR-CG-033)` }
    : /manager/.test(t)
      ? { level: "L3", reason: "Guest asked for a manager (BR-CG-037)" }
      : ctx.chasedBefore
        ? { level: "L2", reason: "Guest chased the same request (BR-CG-032)" }
        : null;

  const confidence = found[0] === "IN-K05" ? 0.42 : Math.min(0.97, 0.78 + 0.06 * found.length);
  const reply = hits.map((h) => h.guestLine).join(" ");
  const first = hits[0];
  const disposition = complaint ? "COMPLAINT_ESCALATED" : first.intent.fulfilment === "REQUEST" ? "REQUEST_CREATED" : first.intent.fulfilment === "BOOKING" ? "BOOKED" : first.intent.fulfilment === "HANDOVER" ? (first.intent.id === "IN-K05" ? "NOT_UNDERSTOOD" : "HANDED_OVER") : first.intent.fulfilment === "SELF_SERVE" ? "SELF_SERVED" : first.outcome.startsWith("Verification") ? "VERIFICATION_FAILED" : "ANSWERED";
  if (/\bid\b|passport|aadhaar/.test(t)) {
    guardrails.push("ID documents are refused and deleted; guest is sent the secure check-in link (BR-CG-054)");
  }
  return { emergency: false, sentiment, confidence, hits, escalation, reply, disposition, guardrails };
}

/* ---------- service requests: SLA clocks and escalation (sections 6.1, 8) ---------- */

export type RequestStatus = "new" | "accepted" | "in_progress" | "done" | "scheduled" | "waiting_payment" | "reopened";

export interface RequestEvent {
  at: string;
  text: string;
}

export interface ServiceRequest {
  id: string;
  intent: string;
  room: string;
  guest: string;
  vip: boolean;
  language: string;
  channel: "WhatsApp" | "Voice" | "In-room phone";
  created: string;
  details: string;
  priority: Priority;
  dept: string;
  status: RequestStatus;
  assignee?: string;
  acceptedAt?: string;
  reassignments: number;
  chased: number;
  sentiment: number;
  reopened: number;
  /** Guest-visible ETA note, or why it is scheduled / waiting. */
  note?: string;
  attachments?: string[];
  scheduledFor?: string;
  stranded?: { updateSentAt: string };
  events: RequestEvent[];
}

export interface Clock {
  ackDue: string | null;
  resolveDue: string | null;
  ackState: "n/a" | "met" | "due" | "late";
  resolveState: "n/a" | "on_track" | "late" | "closed";
  ackMinutes: number | null;
  resolveMinutes: number | null;
}

export function clockOf(req: ServiceRequest, now: string): Clock {
  const intent = intentById(req.intent);
  const priorityDefault = req.priority === "P1" && intent.priority !== "P1" ? { ack: 2, res: 15 } : null;
  const ack = priorityDefault ? priorityDefault.ack : intent.ack;
  const res = priorityDefault ? priorityDefault.res : intent.res;
  const base = req.reopened > 0 ? req.events[req.events.length - 1].at : req.created;
  const ackDue = ack !== null && ack > 0 ? addMin(base, ack) : null;
  const resolveDue = req.scheduledFor ? req.scheduledFor : res !== null && res > 0 ? addMin(base, res) : null;
  const nowMs = toMs(now);
  const accepted = req.acceptedAt !== undefined;
  const parked = req.status === "scheduled" || req.status === "waiting_payment";
  const ackState: Clock["ackState"] = ackDue === null || parked ? "n/a" : accepted ? "met" : nowMs > toMs(ackDue) ? "late" : "due";
  const closed = req.status === "done";
  const resolveState: Clock["resolveState"] = resolveDue === null ? "n/a" : closed ? "closed" : req.status === "scheduled" || req.status === "waiting_payment" ? "on_track" : nowMs > toMs(resolveDue) ? "late" : "on_track";
  return {
    ackDue,
    resolveDue,
    ackState,
    resolveState,
    ackMinutes: ackDue ? Math.round((toMs(ackDue) - nowMs) / 60000) : null,
    resolveMinutes: resolveDue ? Math.round((toMs(resolveDue) - nowMs) / 60000) : null,
  };
}

export interface Escalation {
  level: "L0" | "L1" | "L2" | "L3" | "L4";
  reasons: { rule: string; text: string }[];
}

export const LEVELS: { level: Escalation["level"]; who: string; role: string }[] = [
  { level: "L0", who: "AI concierge", role: "Handles, routes, monitors" },
  { level: "L1", who: "Assigned staff member", role: "Does the work" },
  { level: "L2", who: "Department supervisor", role: "Reassigns, unblocks, fixes" },
  { level: "L3", who: "Duty manager (packages: operations lead)", role: "Complaints, service recovery, guest contact" },
  { level: "L4", who: "Front office manager or general manager", role: "Serious complaints, legal or safety matters, repeat failures" },
];

const LVL = ["L0", "L1", "L2", "L3", "L4"] as const;

export function escalationOf(req: ServiceRequest, now: string): Escalation {
  const clock = clockOf(req, now);
  const reasons: Escalation["reasons"] = [];
  let top = req.acceptedAt ? 1 : 0;
  const bump = (to: number, rule: string, text: string) => {
    reasons.push({ rule, text });
    top = Math.max(top, to);
  };
  const intent = intentById(req.intent);
  const nowMs = toMs(now);

  if (req.reassignments >= CG_RULES.maxReassign && !req.acceptedAt) {
    bump(2, "BR-CG-015, 030", `Not accepted after ${req.reassignments} reassignments: supervisor queue`);
  } else if (clock.ackState === "late") {
    reasons.push({ rule: "BR-CG-015", text: "Acknowledge SLA missed: reassigned to the next person on duty" });
  }
  if (clock.resolveState === "late" && clock.resolveDue) {
    const res = intent.res ?? 0;
    const late = Math.round((nowMs - toMs(clock.resolveDue)) / 60000);
    if (res > 0 && late >= res * 0.5) {
      bump(3, "BR-CG-031", `Resolve SLA missed by ${late} min, past +50% of the ${res}-minute SLA: duty manager`);
    } else {
      bump(2, "BR-CG-031", `Resolve SLA missed by ${late} min: department supervisor`);
    }
  }
  if (req.chased >= 2) {
    bump(2, "BR-CG-032", `Guest chased ${req.chased} times: priority raised, supervisor told`);
  }
  if (req.sentiment <= CG_RULES.sentimentThreshold) {
    bump(3, "BR-CG-033", `Sentiment ${req.sentiment.toFixed(2)}: complaint workflow, duty manager at once`);
  }
  if (req.reopened > 0) {
    bump(2, "BR-CG-034", "Reopened (“still not fixed”): P1, supervisor");
  }
  if (req.vip && (clock.ackState === "late" || clock.resolveState === "late")) {
    bump(3, "BR-CG-035", "SLA missed for a VIP guest: duty manager");
  }
  if (req.stranded) {
    const since = Math.round((nowMs - toMs(req.stranded.updateSentAt)) / 60000);
    if (since >= CG_RULES.driverMissingMin) {
      bump(3, "BR-CG-042", `No driver ${since} min after the update: operations arranges a taxi at the client's cost, operations lead alerted`);
    }
  }
  return { level: LVL[top], reasons };
}

/** Next level up if the current escalation is not acknowledged in time (BR-CG-044). */
export function ackWindow(level: Escalation["level"]): number | null {
  return level === "L2" ? CG_RULES.ackMin.L2 : level === "L3" ? CG_RULES.ackMin.L3 : level === "L4" ? CG_RULES.ackMin.L4 : null;
}

/* ---------- notification ladder (BR-CG-016) ---------- */

export function notifyLadder(priority: Priority): { at: string; step: string }[] {
  const ladder = [
    { at: "0 min", step: "App push to the assignee" },
    { at: "1 min", step: "WhatsApp to the staff number, if not seen" },
  ];
  if (priority === "P1") {
    ladder.push({ at: "2 min", step: "Automated call: “Press 1 to accept, 2 if you can't”" });
  }
  ladder.push({ at: `${priority === "P1" ? 2 : 5} min`, step: "Not accepted: reassigned to the next person" });
  return ladder;
}

/* ---------- late checkout (6.6) ---------- */

export interface LateCheckoutInput {
  requested: string;
  arrivalTonight: boolean;
  occupancyAboveThreshold: boolean;
  roomFree: boolean;
  tierGuaranteedUntil?: string;
}

export function lateCheckout(input: LateCheckoutInput): { outcome: "granted" | "offered" | "request" | "granted_tier"; text: string } {
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  if (input.tierGuaranteedUntil && toMin(input.requested) <= toMin(input.tierGuaranteedUntil)) {
    return { outcome: "granted_tier", text: `Granted to ${input.requested}: the guest's loyalty tier guarantees late checkout until ${input.tierGuaranteedUntil}.` };
  }
  if (input.arrivalTonight || input.occupancyAboveThreshold) {
    return { outcome: "request", text: "Room needed or occupancy above the threshold: request to front office to decide within 30 minutes; the guest is told it is being checked." };
  }
  if (toMin(input.requested) <= toMin(CG_RULES.freeLateCheckout)) {
    return { outcome: "granted", text: `Granted in the PMS until ${input.requested}: within the free limit of ${CG_RULES.freeLateCheckout}.` };
  }
  return input.roomFree
    ? { outcome: "offered", text: `Later than ${CG_RULES.freeLateCheckout} and the room is free: offered at the property's charge, with consent and a payment link or room charge.` }
    : { outcome: "request", text: "Room not confirmed free: request to front office to decide." };
}

/* ---------- routing (7) ---------- */

export interface Staff {
  name: string;
  role: string;
  dept: Dept;
  zones: string[];
  skills: string[];
  languages: string[];
  onDuty: boolean;
  open: number;
}

export function assign(dept: Dept, zone: string, skill: string | null, roster: Staff[]): { staff: Staff | null; why: string } {
  const pool = roster.filter((s) => s.dept === dept && s.onDuty);
  if (pool.length === 0) {
    return { staff: null, why: "Nobody on duty: alternate owner or scheduled for opening (BR-CG-013)" };
  }
  const byZone = pool.filter((s) => s.zones.includes(zone));
  const candidates = byZone.length > 0 ? byZone : pool;
  const withSkill = skill ? candidates.filter((s) => s.skills.includes(skill)) : candidates;
  const finalPool = withSkill.length > 0 ? withSkill : candidates;
  const best = [...finalPool].sort((a, b) => a.open - b.open)[0];
  return { staff: best, why: `${byZone.length > 0 ? `covers ${zone}` : "no one covers the zone"}${skill && withSkill.length > 0 ? `, has the ${skill} skill` : ""}, fewest open requests (${best.open})` };
}

/** Department open? Returns the minutes until opening if closed. */
export function deptOpen(dept: Dept, now: string): { open: boolean; opensAt?: string } {
  const info = DEPTS.find((d) => d.code === dept)!;
  if (info.hours === "24 h") {
    return { open: true };
  }
  const [from, to] = info.hours.split("–");
  const hhmm = now.slice(11, 16);
  if (hhmm >= from && hhmm < to) {
    return { open: true };
  }
  return { open: false, opensAt: from };
}

export function fmtClock(minutes: number | null): string {
  if (minutes === null) {
    return "–";
  }
  return minutes >= 0 ? `${minutes} min left` : `${Math.abs(minutes)} min late`;
}

export function fmtAt(at: string | null): string {
  return at ? fmtDate(at, true).replace(/^\d+ \w+, /, "") : "–";
}
