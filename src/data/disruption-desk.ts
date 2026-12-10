import type { CareItem, PackageNet, Severity } from "./disruption-engine";

/** Sample disruptions, aligned to the suite clock: 8 Oct 2026, 10:00. */

export const DUBAI_PACKAGE: PackageNet = {
  currency: "EUR",
  components: [
    { id: "flights", label: "Flights", net: 900 },
    { id: "hotel", label: "Hotel, 4 nights", net: 1000, units: 4 },
    { id: "transfers", label: "Transfers (2 × 50)", net: 100, units: 2 },
    { id: "activities", label: "Activities", net: 150 },
  ],
  margin: 250,
};

export type EventStatus = "pending_confirmation" | "active" | "closed";

export interface DisruptionEvent {
  id: string;
  scenario: string;
  title: string;
  source: string;
  scope: string;
  reportedAt: string;
  status: EventStatus;
  waiver: boolean;
  affected: number;
  bySeverity: Record<Severity, number>;
  byState: Record<string, number>;
  inDestination: number;
  specialAssistance: number;
  note?: string;
  waves?: { wave: number; who: string; size: number; status: "done" | "running" | "queued"; reached: number }[];
}

export const EVENTS: DisruptionEvent[] = [
  {
    id: "evt_01JF7C",
    scenario: "DS-05",
    title: "Goa airport closed: cyclone warning",
    source: "Declared by the disruption manager",
    scope: "Airport GOI, 9–10 Oct, all arrivals and departures",
    reportedAt: "2026-10-08T07:40",
    status: "active",
    waiver: true,
    affected: 612,
    bySeverity: { S1: 612, S2: 0, S3: 0, S4: 0 },
    byState: { options_sent: 268, guest_decided: 141, executing: 37, resolved: 96, in_queue: 22, assessing: 48 },
    inDestination: 184,
    specialAssistance: 9,
    note: "Mass mode switched on automatically (612 bookings, threshold 50). Waiver applies to every matching booking: free postpone or cancel.",
    waves: [
      { wave: 1, who: "In destination, departing 9 Oct", size: 184, status: "done", reached: 179 },
      { wave: 2, who: "Arriving 9 Oct", size: 200, status: "done", reached: 188 },
      { wave: 3, who: "Arriving 10 Oct", size: 200, status: "running", reached: 112 },
      { wave: 4, who: "Departing 10 Oct (not yet travelling)", size: 28, status: "queued", reached: 0 },
    ],
  },
  {
    id: "evt_01JF2A",
    scenario: "DS-01",
    title: "Flight XX123 Delhi → Dubai, 10 Oct, cancelled",
    source: "Core booking platform (trusted); same cancellation also came by supplier email, merged",
    scope: "Flight XX123, 10 Oct, DEL → DXB. Airline rebooked passengers on XX125, 11 Oct 09:30, arriving 11:45",
    reportedAt: "2026-10-08T08:12",
    status: "active",
    waiver: false,
    affected: 14,
    bySeverity: { S1: 0, S2: 14, S3: 0, S4: 0 },
    byState: { options_sent: 9, guest_decided: 3, executing: 1, resolved: 1 },
    inDestination: 0,
    specialAssistance: 1,
  },
  {
    id: "evt_01JF5H",
    scenario: "DS-06",
    title: "Sea Breeze Resort, Goa: oversold by 2 rooms tonight",
    source: "PMS forecast (trusted)",
    scope: "Property GOA-SB, night of 8 Oct",
    reportedAt: "2026-10-08T06:30",
    status: "active",
    waiver: false,
    affected: 2,
    bySeverity: { S1: 2, S2: 0, S3: 0, S4: 0 },
    byState: { guest_decided: 1, executing: 1 },
    inDestination: 0,
    specialAssistance: 0,
  },
  {
    id: "evt_01JF6K",
    scenario: "DS-01",
    title: "Flight XX208 Dubai → Delhi tonight cancelled",
    source: "Core booking platform (trusted)",
    scope: "Flight XX208, 8 Oct 22:40. Airline rebooked on 9 Oct 09:00",
    reportedAt: "2026-10-08T09:20",
    status: "active",
    waiver: false,
    affected: 3,
    bySeverity: { S1: 3, S2: 0, S3: 0, S4: 0 },
    byState: { resolved: 2, executing: 1 },
    inDestination: 3,
    specialAssistance: 0,
  },
  {
    id: "evt_01JF4B",
    scenario: "DS-02",
    title: "Flight XX331 Mumbai → Singapore retimed",
    source: "Core booking platform (trusted)",
    scope: "Flight XX331, 2 Nov. Two schedule changes on different dates",
    reportedAt: "2026-10-08T05:55",
    status: "active",
    waiver: false,
    affected: 6,
    bySeverity: { S1: 0, S2: 0, S3: 2, S4: 4 },
    byState: { auto_resolved: 4, options_sent: 2 },
    inDestination: 0,
    specialAssistance: 0,
  },
  {
    id: "evt_01JF8P",
    scenario: "DS-11",
    title: "Sunset cruise “probably cancelled” on 12 Oct",
    source: "Supplier email (not trusted): waiting for the disruption manager to confirm",
    scope: "Supplier Coastal Cruises, 12 Oct",
    reportedAt: "2026-10-08T09:48",
    status: "pending_confirmation",
    waiver: false,
    affected: 11,
    bySeverity: { S1: 0, S2: 11, S3: 0, S4: 0 },
    byState: { detected: 11 },
    inDestination: 0,
    specialAssistance: 0,
    note: "No guest is contacted until the event is confirmed (BR-DR-010).",
  },
];

/* ---------- cases ---------- */

export type CaseState = "detected" | "assessing" | "auto_resolved" | "options_sent" | "in_queue" | "guest_decided" | "executing" | "awaiting_supplier" | "resolved" | "closed" | "no_action";

export const CASE_STATE_LABELS: Record<CaseState, string> = {
  detected: "Detected",
  assessing: "Assessing",
  auto_resolved: "Auto-resolved",
  options_sent: "Options sent",
  in_queue: "With operations",
  guest_decided: "Guest decided",
  executing: "Executing",
  awaiting_supplier: "Awaiting supplier",
  resolved: "Resolved",
  closed: "Closed",
  no_action: "No action",
};

export interface CaseOption {
  key: string;
  label: string;
  detail: string;
  originalSell?: number;
  altSell?: number;
  walk?: boolean;
  refund?: string;
}

export interface DisruptionCase {
  id: string;
  eventId: string;
  scenario: string;
  booking: string;
  guest: string;
  product: string;
  party: string;
  currency: string;
  startsAt: string;
  detectedAt: string;
  contactedAt?: string;
  inDestination: boolean;
  vip: boolean;
  children: boolean;
  specialAssistance: boolean;
  delayMin?: number;
  stranded?: boolean;
  state: CaseState;
  impact: { item: string; effect: string; adjustment: string }[];
  options: CaseOption[];
  defaultOption?: string;
  chosen?: string;
  care?: CareItem[];
  messages: { id: string; at: string; channel: string; text: string }[];
  note?: string;
}

export const CASES: DisruptionCase[] = [
  {
    id: "DC-2201",
    eventId: "evt_01JF2A",
    scenario: "DS-01",
    booking: "GBD5X1KA",
    guest: "Arjun Menon",
    product: "Dubai holiday, 10–16 Oct, flights + 4 nights",
    party: "2 adults",
    currency: "EUR",
    startsAt: "2026-10-10T09:40",
    detectedAt: "2026-10-08T08:12",
    contactedAt: "2026-10-08T08:31",
    inDestination: false,
    vip: false,
    children: false,
    specialAssistance: false,
    state: "options_sent",
    impact: [
      { item: "Flight XX123, 10 Oct", effect: "Cancelled", adjustment: "Airline rebooked on XX125, 11 Oct 09:30, arriving 11:45" },
      { item: "Arrival transfer, 10 Oct", effect: "Re-timed", adjustment: "Moved to 11 Oct, 12:30 pickup" },
      { item: "Hotel night, 10 Oct", effect: "Unusable", adjustment: "Released, hotel's no-show waived, night refunded" },
      { item: "Desert safari, 11 Oct", effect: "Re-timed", adjustment: "Moved to 12 Oct, supplier availability confirmed" },
      { item: "Rest of the trip", effect: "Unchanged", adjustment: "–" },
    ],
    options: [
      { key: "A", label: "Keep the airline's new flight", detail: "11 Oct 09:30. We move the transfer and safari and refund the unused hotel night.", refund: "night" },
      { key: "B", label: "Alternative flight on 10 Oct", detail: "Another airline at 21:50 on 10 Oct.", originalSell: 1004.65, altSell: 1139.65 },
      { key: "C", label: "Cancel the whole trip", detail: "Full refund of the package, or a voucher worth 110%.", refund: "whole" },
    ],
    defaultOption: "A",
    messages: [
      { id: "DR-01", at: "2026-10-08T08:31", channel: "WhatsApp + AI call", text: "Important update on booking GBD5X1KA: your flight to Dubai on 10 Oct has been cancelled by the airline. Your options: A) Keep the airline's new flight on 11 Oct at 09:30; we'll move your transfer and safari and refund the unused hotel night. B) Fly on 10 Oct at 21:50 with another airline at no extra cost. C) Cancel the whole trip with a full refund. Please choose by 14:31; otherwise we'll go ahead with A." },
      { id: "DR-03", at: "2026-10-08T11:31", channel: "WhatsApp", text: "Reminder: please choose an option for booking GBD5X1KA by 14:31, or we'll go ahead with A." },
    ],
  },
  {
    id: "DC-2203",
    eventId: "evt_01JF2A",
    scenario: "DS-01",
    booking: "GBD5X3RT",
    guest: "Shalini Gupta",
    product: "Dubai holiday, 10–15 Oct",
    party: "1 adult (wheelchair user)",
    currency: "EUR",
    startsAt: "2026-10-10T09:40",
    detectedAt: "2026-10-08T08:12",
    contactedAt: "2026-10-08T08:22",
    inDestination: false,
    vip: false,
    children: false,
    specialAssistance: true,
    state: "in_queue",
    impact: [
      { item: "Flight XX123, 10 Oct", effect: "Cancelled", adjustment: "Airline rebooked on XX125, 11 Oct 09:30" },
      { item: "Wheelchair assistance", effect: "Re-timed", adjustment: "Request moved to XX125 with the airline" },
      { item: "Accessible transfer, 10 Oct", effect: "Re-timed", adjustment: "Moved to 11 Oct, 12:30" },
    ],
    options: [
      { key: "A", label: "Keep the airline's new flight", detail: "Assistance re-requested on XX125.", refund: "night" },
      { key: "C", label: "Cancel with a full refund", detail: "Or a 110% voucher.", refund: "whole" },
    ],
    note: "Special assistance: an operations agent called within 10 minutes and owns this case. Not left to self-service (BR-DR-076).",
    messages: [{ id: "SA-06", at: "2026-10-08T08:12", channel: "Staff app", text: "Special-assistance traveller affected: contact now." }],
  },
  {
    id: "DC-2207",
    eventId: "evt_01JF2A",
    scenario: "DS-01",
    booking: "GBD6M2LP",
    guest: "Rakesh Iyer",
    product: "Dubai city break, 10–13 Oct",
    party: "2 adults",
    currency: "EUR",
    startsAt: "2026-10-10T09:40",
    detectedAt: "2026-10-08T08:12",
    inDestination: false,
    vip: true,
    children: false,
    specialAssistance: false,
    state: "assessing",
    impact: [
      { item: "Flight XX123, 10 Oct", effect: "Cancelled", adjustment: "Airline rebooked on XX125, 11 Oct" },
      { item: "Hotel night, 10 Oct (of 3)", effect: "Unusable", adjustment: "A third of the stay lost" },
    ],
    options: [
      { key: "A", label: "Keep the airline's new flight", detail: "Lose one of three nights, refunded.", refund: "night" },
      { key: "B", label: "Alternative flight on 10 Oct", detail: "Only seat left is business class with another airline.", originalSell: 1004.65, altSell: 1456.74 },
    ],
    note: "The best alternative costs 45% more than the original flight: above the 30% cap, so it needs disruption manager approval before it is offered (EX-DR-005).",
    messages: [{ id: "SA-05", at: "2026-10-08T08:20", channel: "Staff app", text: "Price difference above cap: option B +45%. Approve · Reject" }],
  },
  {
    id: "DC-2310",
    eventId: "evt_01JF6K",
    scenario: "DS-01",
    booking: "GBP9K4NW",
    guest: "Farhan Qureshi",
    product: "Dubai holiday, return flight",
    party: "2 adults",
    currency: "EUR",
    startsAt: "2026-10-08T22:40",
    detectedAt: "2026-10-08T09:20",
    contactedAt: "2026-10-08T09:31",
    inDestination: true,
    vip: false,
    children: false,
    specialAssistance: false,
    stranded: true,
    delayMin: 620,
    state: "resolved",
    impact: [
      { item: "Return flight XX208, 8 Oct 22:40", effect: "Cancelled", adjustment: "Airline rebooked on 9 Oct 09:00" },
      { item: "Hotel, night of 8 Oct", effect: "Added", adjustment: "Current hotel extended by one night" },
      { item: "Departure transfer", effect: "Re-timed", adjustment: "Moved to 9 Oct, 06:00" },
    ],
    options: [],
    care: [
      { type: "hotel", text: "Current hotel extended one night", amount: 140, cap: 150, mode: "arranged" },
      { type: "meal", text: "Dinner and breakfast, 2 travellers × 2 meal windows", amount: 80, cap: 80, mode: "arranged" },
      { type: "transport", text: "Departure transfer moved to 06:00", amount: 0, cap: 50, mode: "arranged" },
    ],
    messages: [
      { id: "DR-06", at: "2026-10-08T09:31", channel: "WhatsApp + AI call", text: "We've arranged your hotel for tonight: the same hotel, one more night. Transport: pickup at 06:00. Meals: up to EUR 20 per person per meal. Your new flight is 9 Oct, 09:00. The airline may also owe you care or compensation under its own rules." },
    ],
  },
  {
    id: "DC-2311",
    eventId: "evt_01JF6K",
    scenario: "DS-01",
    booking: "GBP9K4NX",
    guest: "Leela Varghese",
    product: "Dubai holiday, return flight",
    party: "1 adult",
    currency: "EUR",
    startsAt: "2026-10-08T22:40",
    detectedAt: "2026-10-08T09:20",
    contactedAt: "2026-10-08T09:33",
    inDestination: true,
    vip: false,
    children: false,
    specialAssistance: false,
    stranded: true,
    delayMin: 620,
    state: "executing",
    impact: [{ item: "Return flight XX208", effect: "Cancelled", adjustment: "Rebooked 9 Oct 09:00" }],
    options: [],
    care: [
      { type: "hotel", text: "Booked her own airport hotel; receipt uploaded", amount: 180, cap: 150, mode: "reimburse" },
      { type: "meal", text: "Dinner and breakfast, 1 traveller × 2 meal windows", amount: 34, cap: 40, mode: "reimburse" },
    ],
    note: "Receipt EUR 180 against the EUR 150 cap: EUR 150 reimbursed within 7 days; EUR 30 above the cap waits for approval (EX-DR-011).",
    messages: [{ id: "DR-09", at: "2026-10-08T09:40", channel: "WhatsApp secure link", text: "Please upload receipts for your hotel and meals here, and we'll reimburse up to the limits within 7 days." }],
  },
  {
    id: "DC-2401",
    eventId: "evt_01JF5H",
    scenario: "DS-06",
    booking: "GBW8T1QE",
    guest: "Vikram Shetty",
    product: "Sea Breeze Resort, Goa, 8–11 Oct",
    party: "2 adults",
    currency: "INR",
    startsAt: "2026-10-08T14:00",
    detectedAt: "2026-10-08T06:30",
    contactedAt: "2026-10-08T08:45",
    inDestination: false,
    vip: false,
    children: false,
    specialAssistance: false,
    state: "executing",
    impact: [
      { item: "Night of 8 Oct", effect: "Walked", adjustment: "Ocean Crest, 5-star, 3 km away, at the client's cost" },
      { item: "Transport", effect: "Added", adjustment: "Car to Ocean Crest tonight and back at 11:00 on 9 Oct" },
      { item: "Nights of 9–10 Oct", effect: "Unchanged", adjustment: "Back at Sea Breeze with a room upgrade" },
    ],
    options: [{ key: "A", label: "Walk for one night", detail: "Equal or better hotel within 5 km, car both ways, upgrade on return.", originalSell: 11000, altSell: 16500, walk: true }],
    chosen: "A",
    note: "Selected as one of the two latest arrivals with no special requests. The duty manager called this morning; PMS marked walked.",
    messages: [{ id: "SA-07", at: "2026-10-08T06:30", channel: "Staff app", text: "Hotel walk needed: 2 guests, alternatives within 5 km." }],
  },
  {
    id: "DC-2502",
    eventId: "evt_01JF4B",
    scenario: "DS-02",
    booking: "GBP9R6KN",
    guest: "Ananya Iyer",
    product: "Singapore and Bali, departs 2 Nov",
    party: "2 adults + 1 child",
    currency: "EUR",
    startsAt: "2026-11-02T06:10",
    detectedAt: "2026-10-08T05:55",
    contactedAt: "2026-10-08T06:00",
    inDestination: false,
    vip: false,
    children: true,
    specialAssistance: false,
    delayMin: 45,
    state: "auto_resolved",
    impact: [
      { item: "Flight XX331, 2 Nov", effect: "Re-timed", adjustment: "Departs 45 minutes later, same day" },
      { item: "Arrival transfer", effect: "Re-timed", adjustment: "Pickup moved 45 minutes later" },
    ],
    options: [],
    messages: [{ id: "DR-02", at: "2026-10-08T06:00", channel: "WhatsApp", text: "Update on booking GBP9R6KN: your flight now leaves 45 minutes later. We've already adjusted your airport pickup; nothing else changes and there's no cost to you." }],
  },
  {
    id: "DC-2503",
    eventId: "evt_01JF4B",
    scenario: "DS-02",
    booking: "GBP9R7AA",
    guest: "Dev Malhotra",
    product: "Singapore city break, departs 3 Nov",
    party: "2 adults",
    currency: "EUR",
    startsAt: "2026-11-03T23:30",
    detectedAt: "2026-10-08T05:55",
    contactedAt: "2026-10-08T06:20",
    inDestination: false,
    vip: false,
    children: false,
    specialAssistance: false,
    delayMin: 240,
    state: "options_sent",
    impact: [
      { item: "Flight XX331, 3 Nov 23:30", effect: "Re-timed", adjustment: "Now 4 Nov 03:30, a day change" },
      { item: "Hotel night of 3 Nov", effect: "Unusable", adjustment: "Arrival moves into the next morning" },
    ],
    options: [
      { key: "A", label: "Accept the new time", detail: "Transfer re-timed; late arrival noted at the hotel." },
      { key: "B", label: "Alternative flight on 3 Nov", detail: "Another airline at 21:15, same cabin.", originalSell: 520, altSell: 590 },
      { key: "C", label: "Cancel free", detail: "Significant change: full refund.", refund: "whole" },
    ],
    defaultOption: "A",
    messages: [{ id: "DR-01", at: "2026-10-08T06:20", channel: "WhatsApp", text: "Important update on booking GBP9R7AA: your flight on 3 Nov now leaves at 03:30 on 4 Nov. Your options: A) Accept the new time. B) Fly at 21:15 on 3 Nov with another airline at no extra cost. C) Cancel free with a full refund. Please choose by 10 Oct, 06:20; otherwise we'll go ahead with A." }],
  },
  {
    id: "DC-2601",
    eventId: "evt_01JF7C",
    scenario: "DS-05",
    booking: "GBW4T8LM",
    guest: "Neil D'Costa",
    product: "Sea Breeze Resort, Goa, checking out 9 Oct",
    party: "2 adults",
    currency: "INR",
    startsAt: "2026-10-09T13:20",
    detectedAt: "2026-10-08T07:40",
    contactedAt: "2026-10-08T07:52",
    inDestination: true,
    vip: false,
    children: false,
    specialAssistance: false,
    state: "guest_decided",
    impact: [
      { item: "Departure flight, 9 Oct", effect: "Cancelled", adjustment: "Airport closed; airline rebooking 11 Oct" },
      { item: "Hotel", effect: "Added", adjustment: "Two more nights at Sea Breeze under the waiver" },
    ],
    options: [
      { key: "A", label: "Stay two more nights", detail: "Hotel extended under the event waiver; new flight 11 Oct." },
      { key: "B", label: "Leave by road to Mumbai", detail: "Car to Mumbai, flight from BOM on 9 Oct." },
    ],
    chosen: "A",
    note: "Wave 1: in destination, departing 9 Oct. The guest chose A on WhatsApp.",
    messages: [{ id: "DR-08", at: "2026-10-08T07:45", channel: "WhatsApp campaign", text: "A cyclone warning is affecting travel to and from Goa on 9–10 Oct. If your booking is affected, we'll contact you with your options by 10:00. No need to call; you can reply here." }],
  },
];
