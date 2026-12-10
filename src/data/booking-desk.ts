/**
 * The booking book the Booking Management desk works from, as of DESK_NOW (8 Oct 2026, 10:00).
 * A mixed book: own-hotel stays and packages, every channel, every state the desk acts on.
 * GBX7K2QM is the Booking BRD's worked example (Goa, INR 39,530) and GBP8L3VD its EUR package.
 * Values are listed in context/use-cases/booking-management.md.
 */

import type { Booking, OutreachTrigger } from "./booking-engine";

const flexible = { kind: "flexible" as const, freeDays: 3, cutoff: "14:00" };

export const BOOKINGS: Booking[] = [
  {
    ref: "GBR7V2PA",
    title: "Lakeview Palace, Udaipur · 3 nights",
    state: "confirmed",
    channel: "VOICE",
    leadGuest: "Sanjay Kulkarni",
    phone: "+91 98XXX X4410",
    language: "Hindi",
    party: "2 adults",
    currency: "INR",
    bookedAt: "2026-08-20T12:10",
    start: "2026-10-20",
    end: "2026-10-23",
    stay: {
      property: "Lakeview Palace",
      city: "Udaipur",
      roomType: "Heritage Lake Room",
      ratePlan: "Flexible · room and breakfast",
      mealPlan: "Breakfast",
      policy: flexible,
      nights: [
        { date: "2026-10-20", amount: 14000 },
        { date: "2026-10-21", amount: 14000 },
        { date: "2026-10-22", amount: 14000 },
      ],
      adults: 2,
      childAges: [],
      childPerNight: 0,
      taxName: "GST",
      taxPct: 18,
    },
    payments: [
      { type: "deposit", amount: 14868, status: "paid", at: "2026-08-20T12:18", ref: "pay_8KQ2" },
      { type: "balance", amount: 34692, status: "overdue", due: "2026-10-06T10:00" },
    ],
    versions: [{ version: 1, at: "2026-08-20T12:18", change: "Booked on an inbound call", difference: 0, actor: "Booking Agent", channel: "Voice" }],
    confirmedAt: "2026-08-20T12:20",
    marketingConsent: false,
    changeOptions: [{ id: "shorten", label: "Drop the night of 22 Oct", kind: "shorten" }],
    note: "Balance overdue since 6 Oct. The grace period ends today: unless paid, the booking auto-cancels and the policy is applied to the deposit. It is still before the free deadline, so the deposit comes back in full.",
  },
  {
    ref: "GBP8L3VD",
    title: "Dubai holiday · 6 nights with flights",
    state: "on_request",
    channel: "WHATSAPP",
    leadGuest: "Ananya Iyer",
    phone: "+91 99XXX X2207",
    language: "English",
    party: "2 adults",
    currency: "EUR",
    bookedAt: "2026-10-07T15:40",
    start: "2027-03-12",
    end: "2027-03-18",
    pkg: {
      name: "Dubai holiday, 6 nights",
      departure: "2027-03-12T09:30",
      returnAt: "2027-03-18T18:45",
      travellers: "2 adults",
      margin: 250,
      components: [
        { id: "flt", type: "flight", label: "Flights Delhi ⇄ Dubai, 2 adults", supplier: "Airline via NDC", at: "2027-03-12T09:30", net: 900, confirmation: "instant", status: "confirmed", policy: { kind: "nonref", label: "Ticketed fare: 100%" } },
        { id: "htl", type: "hotel", label: "Marina hotel, 4 nights", supplier: "Partner hotel", at: "2027-03-12T15:00", net: 1000, confirmation: "instant", status: "confirmed", policy: { kind: "free_until_days", days: 7 } },
        { id: "trf", type: "transfer", label: "Airport transfers, both ways", supplier: "City transfers", at: "2027-03-12T12:30", net: 100, confirmation: "instant", status: "confirmed", policy: { kind: "free_until_hours", hours: 48 } },
        { id: "act", type: "activity", label: "Desert safari with dinner", supplier: "Dunes Adventures", at: "2027-03-13T15:00", net: 150, confirmation: "on_request", status: "awaiting_supplier", policy: { kind: "free_until_hours", hours: 24 } },
      ],
    },
    payments: [
      { type: "deposit", amount: 900, status: "paid", at: "2026-10-07T15:52", ref: "pay_9FD1" },
      { type: "balance", amount: 1500, status: "due", due: "2027-02-10T10:00" },
    ],
    versions: [{ version: 1, at: "2026-10-07T15:52", change: "Booked on WhatsApp", difference: 0, actor: "WhatsApp Booking", channel: "WhatsApp" }],
    marketingConsent: true,
    changeOptions: [
      {
        id: "move",
        label: "Move the trip one day later",
        kind: "package",
        lines: [
          { label: "Airline change fee", amount: 50 },
          { label: "Fare difference", amount: 80 },
          { label: "Supplier service fee", amount: 15 },
          { label: "Hotel nights re-priced", amount: 30 },
          { label: "Transfers (unchanged)", amount: 0 },
          { label: "Package modification fee", amount: 25 },
        ],
      },
    ],
    note: "Desert safari requested from the supplier on 7 Oct, 16:00. Reply due within 24 hours: a decline offers alternatives, or that part is cancelled with a full refund. The guest has the 'booking received' message listing confirmed and pending items.",
  },
  {
    ref: "GBX7K2QM",
    title: "Sea Breeze Resort, Goa · 3 nights",
    state: "confirmed",
    channel: "VOICE",
    leadGuest: "Rohit Sharma",
    phone: "+91 98XXX X1188",
    language: "English",
    party: "2 adults + 1 child (8)",
    currency: "INR",
    display: { currency: "GBP", rate: 103.8 },
    bookedAt: "2026-09-02T11:20",
    start: "2026-10-20",
    end: "2026-10-23",
    stay: {
      property: "Sea Breeze Resort",
      city: "Goa",
      roomType: "Deluxe Sea View",
      ratePlan: "Flexible · breakfast",
      mealPlan: "Breakfast",
      policy: flexible,
      nights: [
        { date: "2026-10-20", amount: 9000 },
        { date: "2026-10-21", amount: 9000 },
        { date: "2026-10-22", amount: 11000 },
      ],
      adults: 2,
      childAges: [8],
      childPerNight: 1500,
      taxName: "GST",
      taxPct: 18,
    },
    payments: [
      { type: "deposit", amount: 11859, status: "paid", at: "2026-09-02T11:31", ref: "pay_7GX4" },
      { type: "balance", amount: 27671, status: "paid", at: "2026-10-05T19:02", ref: "pay_3BN8" },
    ],
    versions: [{ version: 1, at: "2026-09-02T11:31", change: "Booked on an inbound call", difference: 0, actor: "Booking Agent", channel: "Voice" }],
    confirmedAt: "2026-09-02T11:33",
    marketingConsent: true,
    changeOptions: [
      { id: "extend", label: "Add the night of 23 Oct", kind: "extend", night: { date: "2026-10-23", amount: 11000 } },
      { id: "shorten", label: "Drop the night of 22 Oct", kind: "shorten" },
    ],
  },
  {
    ref: "GBQ4M7XT",
    title: "Abu Dhabi sightseeing · 2 days",
    state: "pending_payment",
    channel: "CONCIERGE",
    leadGuest: "Rohit Mehra",
    phone: "+91 98XXX X5531",
    language: "English",
    party: "2 adults",
    currency: "AED",
    bookedAt: "2026-10-08T09:48",
    start: "2026-11-14",
    end: "2026-11-15",
    holdExpires: "2026-10-08T10:18",
    pkg: {
      name: "Abu Dhabi sightseeing, 2 days",
      departure: "2026-11-14T08:00",
      returnAt: "2026-11-15T19:00",
      travellers: "2 adults",
      margin: 180,
      components: [
        { id: "tour", type: "activity", label: "2-day Abu Dhabi tour with guide and transport", supplier: "Gulf Day Tours", at: "2026-11-14T08:00", net: 1200, confirmation: "instant", status: "confirmed", policy: { kind: "free_until_hours", hours: 24 } },
      ],
    },
    payments: [{ type: "deposit", amount: 345, status: "link_sent", due: "2026-10-08T10:18" }],
    versions: [{ version: 1, at: "2026-10-08T09:51", change: "Chosen on a concierge outreach call", difference: 0, actor: "Travel Concierge", channel: "Voice" }],
    marketingConsent: true,
    changeOptions: [],
    note: "Booked from the post-ticketing concierge call this morning. Payment link sent on WhatsApp; confirmed only once the deposit is received (BR-BK-047).",
  },
  {
    ref: "GBM2R9KC",
    title: "Hillcrest Lodge, Munnar · 2 nights",
    state: "held",
    channel: "WHATSAPP",
    leadGuest: "Priya Menon",
    phone: "+91 94XXX X0712",
    language: "Malayalam",
    party: "2 adults",
    currency: "INR",
    bookedAt: "2026-10-08T09:54",
    start: "2026-11-14",
    end: "2026-11-16",
    holdExpires: "2026-10-08T10:24",
    stay: {
      property: "Hillcrest Lodge",
      city: "Munnar",
      roomType: "Valley View Cottage",
      ratePlan: "Flexible · breakfast",
      mealPlan: "Breakfast",
      policy: flexible,
      nights: [
        { date: "2026-11-14", amount: 6500 },
        { date: "2026-11-15", amount: 6500 },
      ],
      adults: 2,
      childAges: [],
      childPerNight: 0,
      taxName: "GST",
      taxPct: 12,
    },
    payments: [{ type: "deposit", amount: 4368, status: "link_sent", due: "2026-10-08T10:24" }],
    versions: [],
    marketingConsent: true,
    changeOptions: [],
    note: "Held for 30 minutes at this price. The 'hold expiring' message goes 10 minutes before the end; if unpaid, the room is released.",
  },
  {
    ref: "GBT6W4HN",
    title: "Harbourline Hotel, Mumbai · 1 night",
    state: "confirmed",
    channel: "CONSOLE",
    leadGuest: "Vikram Joshi",
    phone: "+91 90XXX X3349",
    language: "English",
    party: "1 adult",
    currency: "INR",
    bookedAt: "2026-10-06T16:20",
    start: "2026-10-09",
    end: "2026-10-10",
    stay: {
      property: "Harbourline Hotel",
      city: "Mumbai",
      roomType: "Business King",
      ratePlan: "Non-refundable · room only",
      mealPlan: "Room only",
      policy: { kind: "nonref" },
      nights: [{ date: "2026-10-09", amount: 8200 }],
      adults: 1,
      childAges: [],
      childPerNight: 0,
      taxName: "GST",
      taxPct: 18,
    },
    payments: [{ type: "full", amount: 9676, status: "paid", at: "2026-10-06T16:24", ref: "pay_2HW6" }],
    versions: [{ version: 1, at: "2026-10-06T16:24", change: "Booked by the call centre", difference: 0, actor: "Call-centre agent", channel: "Console" }],
    confirmedAt: "2026-10-06T16:25",
    marketingConsent: false,
    changeOptions: [],
  },
  {
    ref: "GBW4T8LM",
    title: "Sea Breeze Resort, Goa · 3 nights",
    state: "in_stay",
    channel: "WHATSAPP",
    leadGuest: "Neil D'Costa",
    phone: "+91 97XXX X6620",
    language: "English",
    party: "2 adults",
    currency: "INR",
    bookedAt: "2026-09-10T20:05",
    start: "2026-10-06",
    end: "2026-10-09",
    stay: {
      property: "Sea Breeze Resort",
      city: "Goa",
      roomType: "Garden Room",
      ratePlan: "Flexible · breakfast",
      mealPlan: "Breakfast",
      policy: flexible,
      nights: [
        { date: "2026-10-06", amount: 8500 },
        { date: "2026-10-07", amount: 8500 },
        { date: "2026-10-08", amount: 8500 },
      ],
      adults: 2,
      childAges: [],
      childPerNight: 0,
      taxName: "GST",
      taxPct: 18,
    },
    payments: [
      { type: "deposit", amount: 9027, status: "paid", at: "2026-09-10T20:11", ref: "pay_5LM1" },
      { type: "balance", amount: 21063, status: "paid", at: "2026-09-20T09:40", ref: "pay_6LM2" },
    ],
    versions: [{ version: 1, at: "2026-09-10T20:11", change: "Booked on WhatsApp", difference: 0, actor: "WhatsApp Booking", channel: "WhatsApp" }],
    confirmedAt: "2026-09-10T20:12",
    marketingConsent: true,
    changeOptions: [],
  },
  {
    ref: "GBN3D8YU",
    title: "Coral Bay Inn, Kochi · 2 nights",
    state: "cancelled",
    channel: "VOICE",
    leadGuest: "Aditi Rao",
    phone: "+91 96XXX X8815",
    language: "English",
    party: "2 adults",
    currency: "INR",
    bookedAt: "2026-09-25T10:02",
    start: "2026-10-05",
    end: "2026-10-07",
    stay: {
      property: "Coral Bay Inn",
      city: "Kochi",
      roomType: "Harbour Room",
      ratePlan: "Flexible · breakfast",
      mealPlan: "Breakfast",
      policy: flexible,
      nights: [
        { date: "2026-10-05", amount: 7000 },
        { date: "2026-10-06", amount: 7000 },
      ],
      adults: 2,
      childAges: [],
      childPerNight: 0,
      taxName: "GST",
      taxPct: 12,
    },
    payments: [
      { type: "full", amount: 15680, status: "paid", at: "2026-09-25T10:09", ref: "pay_4ND3" },
      { type: "refund", amount: 7840, status: "paid", at: "2026-10-04T12:10", ref: "rf_4ND3" },
    ],
    versions: [
      { version: 1, at: "2026-09-25T10:09", change: "Booked on an inbound call", difference: 0, actor: "Booking Agent", channel: "Voice" },
      { version: 2, at: "2026-10-03T18:05", change: "Cancelled after the free deadline: first night charged", difference: -7840, actor: "Booking Agent", channel: "Voice" },
    ],
    confirmedAt: "2026-09-25T10:10",
    cancelledAt: "2026-10-03T18:05",
    refundAt: "2026-10-04T12:10",
    marketingConsent: true,
    changeOptions: [],
    note: "Cancelled on 3 Oct, after the 2 Oct 14:00 deadline. Penalty INR 7,840 (first night incl. GST) read back and agreed on the call; INR 7,840 refunded to the card on 4 Oct. Cancellation ref CX-31842.",
  },
  {
    ref: "GBK9E2ZA",
    title: "Palm Grove Villas, Alibaug · 2 nights",
    state: "expired",
    channel: "WHATSAPP",
    leadGuest: "Karan Malhotra",
    phone: "+91 93XXX X4402",
    language: "English",
    party: "4 adults",
    currency: "INR",
    bookedAt: "2026-10-07T17:40",
    start: "2026-10-24",
    end: "2026-10-26",
    holdExpires: "2026-10-07T18:10",
    stay: {
      property: "Palm Grove Villas",
      city: "Alibaug",
      roomType: "Two-bedroom Pool Villa",
      ratePlan: "Flexible · breakfast",
      mealPlan: "Breakfast",
      policy: flexible,
      nights: [
        { date: "2026-10-24", amount: 19500 },
        { date: "2026-10-25", amount: 19500 },
      ],
      adults: 4,
      childAges: [],
      childPerNight: 0,
      taxName: "GST",
      taxPct: 18,
    },
    payments: [{ type: "deposit", amount: 13806, status: "due", due: "2026-10-07T18:10" }],
    versions: [],
    marketingConsent: true,
    changeOptions: [],
    note: "Hold expired unpaid at 18:10 and the villa was released. The guest gave marketing consent, so the expired-hold follow-up goes at 11:00 today.",
  },
];

/* ---------- concierge outreach (Journey B) ---------- */

export interface OutreachStage {
  stage: string;
  agent: string;
  guest?: string;
  handling: string;
}

export interface OutreachDisposition {
  l1: string;
  l2: string;
  criticality: "Positive" | "Neutral" | "Negative";
  next: string;
}

export interface OutreachOutcome {
  channel: "VOICE" | "WHATSAPP";
  startedAt: string;
  durationSec: number | null;
  summary: string;
  stages: OutreachStage[];
  dispositions: OutreachDisposition[];
  extracted: { key: string; value: string }[];
  booking?: { ref: string; status: string; total: string; linkExpires: string };
}

export interface OutreachCase {
  trigger: OutreachTrigger;
  outcome?: OutreachOutcome;
}

export const CONCIERGE_PERSONA = "Isha";

export const OUTREACH: OutreachCase[] = [
  {
    trigger: {
      contactId: "PNR-6E4K2Q-CC",
      bookingId: "PNR-6E4K2Q",
      name: "Rohit Mehra",
      phone: "+91 98XXX X5531",
      language: "English",
      receivedAt: "2026-10-08T09:28",
      consent: { whatsapp: true, marketingCalls: true },
      dncListed: false,
      languageSupported: true,
      alreadyContacted: false,
      destinationCovered: true,
      passengers: 2,
      segments: [
        { from: "Delhi", to: "Dubai", toAirport: "DXB", departure: "2026-11-12T09:30", arrival: "2026-11-12T11:45" },
        { from: "Dubai", to: "Delhi", toAirport: "DEL", departure: "2026-11-18T18:45", arrival: "2026-11-18T23:30" },
      ],
    },
    outcome: {
      channel: "VOICE",
      startedAt: "2026-10-08T09:43",
      durationSec: 160,
      summary:
        "Traveller chose a two-day Abu Dhabi sightseeing package for 2 adults on 14–15 Nov, reviewed it on WhatsApp, confirmed the total and received a payment link.",
      stages: [
        { stage: "Opening", agent: `Hello, this is ${CONCIERGE_PERSONA}, an AI assistant calling from your airline. This call may be recorded. Am I speaking with Rohit?`, guest: "Yes, speaking.", handling: "AI disclosure (BR-BK-118)" },
        { stage: "Trip context", agent: "Thank you, Rohit. I see you're flying from Delhi to Dubai on 12 November and returning on 18 November. Is this a good time for a two-minute chat about your trip?", guest: "Sure, go ahead.", handling: "Relevance; respect for time" },
        { stage: "Positioning", agent: "I can help with anything you might need there: airport transfers, a hotel, or sightseeing. It's completely optional. What would be useful?", guest: "Sightseeing, maybe.", handling: "Assistance, not promotion" },
        { stage: "Destination", agent: "Would you like to explore Dubai itself, or also nearby places like Abu Dhabi?", guest: "Abu Dhabi sounds good.", handling: "Nearby from catalogue within 150 km (BR-BK-116)" },
        { stage: "Offer", agent: "Abu Dhabi has some iconic sights, including the Grand Mosque and the city's cultural landmarks. We have curated packages that keep things comfortable and well paced.", handling: "Value first; no long lists" },
        { stage: "Selection", agent: "Would you prefer a one-day overview or a more relaxed two-day package?", guest: "Two days.", handling: "Choice confirmed back" },
        { stage: "Review", agent: "The two-day package covers the Grand Mosque, key cultural landmarks and city highlights, with a guide and transport. I'm sending the details to your WhatsApp now.", handling: "Card delivered in 3 s (BR-BK-120)" },
        { stage: "Q&A", agent: "Mornings are usually best for the Grand Mosque: fewer crowds and cooler weather.", guest: "What's the best time to visit the mosque?", handling: "Answered from the destination knowledge base only (BR-BK-119)" },
        { stage: "Confirmation", agent: "Have a look on WhatsApp. The total for two adults is AED 1,380 including taxes. Shall I go ahead?", guest: "Yes, looks good.", handling: "Price stated before the link (BR-BK-117)" },
        { stage: "Payment", agent: "I've sent a secure payment link on WhatsApp. You can pay whenever convenient before 10:18. I won't ask for card details on this call.", handling: "PAYMENT_LINK_SHARED · no card data (BR-BK-045)" },
        { stage: "Close", agent: "Once you've paid, the confirmation will come on WhatsApp. Thank you, Rohit. Have a great trip!", handling: "Positive brand close" },
      ],
      dispositions: [
        { l1: "Payment Link Shared", l2: "AED 345 deposit · link expires 10:18", criticality: "Positive", next: "Payment follow-up (G-02)" },
        { l1: "Information Shared via WhatsApp", l2: "Package card with inclusions and price", criticality: "Neutral", next: "—" },
      ],
      extracted: [
        { key: "Service opted", value: "Sightseeing package" },
        { key: "Destination", value: "Abu Dhabi" },
        { key: "Package booked", value: "2-day Abu Dhabi sightseeing" },
        { key: "Party size and dates", value: "2 adults · 14–15 Nov" },
        { key: "Special requests", value: "Morning start preferred" },
      ],
      booking: { ref: "GBQ4M7XT", status: "pending_payment", total: "AED 1,380", linkExpires: "2026-10-08T10:18" },
    },
  },
  {
    trigger: {
      contactId: "PNR-AI7Q3M-CC",
      bookingId: "PNR-AI7Q3M",
      name: "Meera Nair",
      phone: "+91 99XXX X7710",
      language: "English",
      receivedAt: "2026-10-07T15:10",
      consent: { whatsapp: true, marketingCalls: true },
      dncListed: false,
      languageSupported: true,
      alreadyContacted: false,
      destinationCovered: true,
      passengers: 3,
      segments: [
        { from: "Bengaluru", to: "Singapore", toAirport: "SIN", departure: "2026-11-02T23:40", arrival: "2026-11-03T06:50" },
        { from: "Singapore", to: "Bengaluru", toAirport: "BLR", departure: "2026-11-08T21:15", arrival: "2026-11-08T23:00" },
      ],
    },
    outcome: {
      channel: "VOICE",
      startedAt: "2026-10-07T15:25",
      durationSec: 212,
      summary:
        "Family of three landing at 06:50 asked about an early airport transfer and a Sentosa day. Wants to check with her husband; asked for a follow-up tomorrow evening.",
      stages: [
        { stage: "Opening", agent: `Hello, this is ${CONCIERGE_PERSONA}, an AI assistant calling from your airline. This call may be recorded. Am I speaking with Meera?`, guest: "Yes.", handling: "AI disclosure" },
        { stage: "Interest", agent: "I can help with an airport transfer, a hotel, or sightseeing in Singapore. What would be useful?", guest: "A transfer from the airport, we land very early. And maybe Sentosa.", handling: "Route by explicit intent" },
        { stage: "Offer", agent: "A private car meets you at arrivals, SGD 68 each way including taxes. The Sentosa day with cable car is SGD 145 per person.", handling: "Two options, value first" },
        { stage: "Close", agent: "No problem, I'll send both on WhatsApp now and check back tomorrow at 6 pm as you asked.", guest: "Let me check with my husband first.", handling: "Interested but reviewing → follow-up at preferred time (BR-BK-122)" },
      ],
      dispositions: [
        { l1: "Interested but Reviewing Options", l2: "Follow-up 9 Oct, 18:00", criticality: "Positive", next: "Follow-up at that time" },
        { l1: "Information Shared via WhatsApp", l2: "Transfer and Sentosa cards", criticality: "Neutral", next: "—" },
      ],
      extracted: [
        { key: "Service opted", value: "Airport transfer, sightseeing" },
        { key: "Type of cab", value: "SUV (3 travellers, luggage)" },
        { key: "Airport drop location", value: "Orchard Road hotel" },
        { key: "Destination", value: "Singapore · Sentosa" },
      ],
    },
  },
  {
    trigger: {
      contactId: "PNR-UK5L8T-CC",
      bookingId: "PNR-UK5L8T",
      name: "Kabir Shah",
      phone: "+91 98XXX X2093",
      language: "English",
      receivedAt: "2026-10-08T08:05",
      consent: { whatsapp: true, marketingCalls: true },
      dncListed: true,
      languageSupported: true,
      alreadyContacted: false,
      destinationCovered: true,
      passengers: 1,
      segments: [
        { from: "Mumbai", to: "London", toAirport: "LHR", departure: "2026-11-20T02:10", arrival: "2026-11-20T07:20" },
        { from: "London", to: "Mumbai", toAirport: "BOM", departure: "2026-11-27T21:30", arrival: "2026-11-28T11:40" },
      ],
    },
    outcome: {
      channel: "WHATSAPP",
      startedAt: "2026-10-08T08:20",
      durationSec: null,
      summary: "Number is on the national do-not-call registry, so no call. Offer card sent on WhatsApp; traveller tapped Airport transfer and is browsing options.",
      stages: [
        { stage: "Offer card (cg_offer)", agent: "Hi Kabir, for your trip to London on 20 Nov, we can arrange an airport transfer, a hotel or sightseeing.", guest: "Tapped: Airport transfer", handling: "Messaging-only outreach (BR-BK-112, 113)" },
        { stage: "WhatsApp booking flow", agent: "Three transfer options from Heathrow with total prices including taxes.", handling: "Journey A steps 3–9" },
      ],
      dispositions: [{ l1: "Information Shared via WhatsApp", l2: "Heathrow transfer options", criticality: "Neutral", next: "Follow-up after 24 h if no action" }],
      extracted: [
        { key: "Service opted", value: "Airport transfer" },
        { key: "Destination", value: "London" },
      ],
    },
  },
  {
    trigger: {
      contactId: "PNR-QR2H6N-CC",
      bookingId: "PNR-QR2H6N",
      name: "Arjun Raman",
      phone: "+91 94XXX X3318",
      language: "Tamil",
      receivedAt: "2026-10-08T09:52",
      consent: { whatsapp: true, marketingCalls: true },
      dncListed: false,
      languageSupported: false,
      alreadyContacted: false,
      destinationCovered: true,
      passengers: 2,
      segments: [
        { from: "Chennai", to: "Doha", toAirport: "DOH", departure: "2026-10-25T04:15", arrival: "2026-10-25T06:30" },
        { from: "Doha", to: "Chennai", toAirport: "MAA", departure: "2026-10-30T20:40", arrival: "2026-10-31T03:30" },
      ],
    },
  },
  {
    trigger: {
      contactId: "PNR-6E9X1B-CC",
      bookingId: "PNR-6E9X1B",
      name: "Farah Ali",
      phone: "+91 91XXX X6604",
      language: "English",
      receivedAt: "2026-10-08T09:10",
      consent: { whatsapp: true, marketingCalls: true },
      dncListed: false,
      languageSupported: true,
      alreadyContacted: false,
      destinationCovered: true,
      passengers: 1,
      segments: [{ from: "Hyderabad", to: "Goa", toAirport: "GOX", departure: "2026-10-09T17:50", arrival: "2026-10-09T19:05" }],
    },
  },
  {
    trigger: {
      contactId: "PNR-6E4K2Q-CC-2",
      bookingId: "PNR-6E4K2Q",
      name: "Rohit Mehra",
      phone: "+91 98XXX X5531",
      language: "English",
      receivedAt: "2026-10-08T09:31",
      consent: { whatsapp: true, marketingCalls: true },
      dncListed: false,
      languageSupported: true,
      alreadyContacted: false,
      duplicateOf: "PNR-6E4K2Q-CC",
      destinationCovered: true,
      passengers: 2,
      segments: [{ from: "Delhi", to: "Dubai", toAirport: "DXB", departure: "2026-11-12T09:30", arrival: "2026-11-12T11:45" }],
    },
  },
];

/* ---------- rule reference (sections 6–10) ---------- */

export interface RuleRow {
  id: string;
  rule: string;
  parameter: string;
  value: string;
  scope: string;
  mode: "Fixed" | "Always on" | "Toggle";
}

export const RULE_SECTIONS: { title: string; rows: RuleRow[] }[] = [
  {
    title: "Availability",
    rows: [
      { id: "BR-BK-010", rule: "PMS is master for own-hotel inventory; the booking step always re-checks live", parameter: "availability.cache_s", value: "60 s", scope: "Property", mode: "Always on" },
      { id: "BR-BK-011", rule: "Overbooking allowance; only staff can sell into it, never the AI agent or WhatsApp", parameter: "inventory.overbook_allowance", value: "0 rooms", scope: "Room type", mode: "Toggle" },
      { id: "BR-BK-014", rule: "Options offered: ordered by fit then price; the AI agent reads at most 3", parameter: "search.max_options", value: "3", scope: "Tenant", mode: "Always on" },
      { id: "BR-BK-015", rule: "When nothing fits: dates ± N days, other rooms, sister properties within X km", parameter: "search.alt_days, alt_radius_km", value: "2 days, 25 km", scope: "Tenant", mode: "Toggle" },
      { id: "BR-BK-017", rule: "Group requests above N rooms or travellers go to staff as an enquiry", parameter: "group.threshold_rooms, _pax", value: "9 rooms, 20 pax", scope: "Property", mode: "Always on" },
    ],
  },
  {
    title: "Pricing, quotes and holds",
    rows: [
      { id: "BR-BK-020", rule: "Stay price = Σ nightly rates + extra persons − length-of-stay discounts + taxes", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-BK-022", rule: "Package price = Σ component net × (1 + margin), rounded to the currency step", parameter: "package.margin_pct", value: "15%", scope: "Package", mode: "Always on" },
      { id: "BR-BK-023", rule: "Shown in the guest's currency; FX (provider + markup) locked at quote", parameter: "fx.markup_pct", value: "2%", scope: "Tenant", mode: "Always on" },
      { id: "BR-BK-026", rule: "Any price the AI speaks or WhatsApp shows is read from the stored quote", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-BK-030", rule: "Hold reserves inventory and price; expiry releases both", parameter: "hold.minutes", value: "Voice 30 · WhatsApp 30 · staff 1,440", scope: "Channel", mode: "Always on" },
      { id: "BR-BK-033", rule: "Un-holdable components re-priced at booking; rises above tolerance need guest acceptance", parameter: "package.reprice_tolerance", value: "2% or 50", scope: "Package", mode: "Always on" },
    ],
  },
  {
    title: "Payment and confirmation",
    rows: [
      { id: "BR-BK-041", rule: "Deposit at booking; balance N days before arrival or departure", parameter: "payment.deposit_pct, balance_days_before", value: "Hotel 30%, 14 d · package 25%, 30 d", scope: "Rate plan", mode: "Always on" },
      { id: "BR-BK-042", rule: "Package deposit is the higher of the package deposit and suppliers' upfront needs", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-BK-044", rule: "Payment links are single-use, fixed amount, expire with the hold, sent on WhatsApp", parameter: "paylink.methods", value: "Per country", scope: "Country", mode: "Always on" },
      { id: "BR-BK-045", rule: "Card numbers are never spoken or typed; detected numbers are redacted", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-BK-046", rule: "Unpaid balance after grace: auto-cancel with policy applied to the deposit", parameter: "payment.balance_grace_days", value: "2 days", scope: "Rate plan", mode: "Toggle" },
      { id: "BR-BK-047", rule: "Inbound bookings are confirmed only after the payment due at booking is received", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-BK-050", rule: "After payment the stay is created in the PMS; on failure retry, then alert staff", parameter: "pms.retry_count", value: "3", scope: "Property", mode: "Always on" },
      { id: "BR-BK-051", rule: "On-request components confirmed within N hours; a decline offers alternatives or a refund", parameter: "supplier.on_request_sla_h", value: "24 h", scope: "Supplier", mode: "Always on" },
    ],
  },
  {
    title: "Modifications",
    rows: [
      { id: "BR-BK-060", rule: "Only changed parts are re-priced at current rates", parameter: "modify.reprice_mode", value: "Changed parts only", scope: "Tenant", mode: "Always on" },
      { id: "BR-BK-061", rule: "Non-refundable plans allow only the listed changes", parameter: "modify.nonref_allowed", value: "Names and add-ons", scope: "Rate plan", mode: "Always on" },
      { id: "BR-BK-063", rule: "Modification fee before and after the free deadline", parameter: "modify.fee_before, fee_after", value: "Hotel 0 / 0 · package 25 / 25", scope: "Rate plan", mode: "Toggle" },
      { id: "BR-BK-067", rule: "AI applies in-rule changes; overrides, waivers, big rises, same-day changes go to staff", parameter: "modify.auto_max_increase_pct", value: "50%, 5 changes", scope: "Tenant", mode: "Always on" },
      { id: "BR-BK-068", rule: "Guest agrees to the difference and fee before the change is applied; consent recorded", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-BK-069", rule: "Increase collected now if fully paid, else added to balance; decrease refunded or credited", parameter: "modify.collect_mode", value: "As stated", scope: "Rate plan", mode: "Always on" },
    ],
  },
  {
    title: "Cancellations and refunds",
    rows: [
      { id: "BR-BK-080", rule: "Hotel penalty follows its tiered policy", parameter: "policy.tiers", value: "Free until 3 days, 14:00; then first night", scope: "Rate plan", mode: "Always on" },
      { id: "BR-BK-081", rule: "Package penalty = higher of the company tier and the sum of supplier penalties", parameter: "package.cancel_mode", value: "Higher of the two", scope: "Package", mode: "Always on" },
      { id: "BR-BK-082", rule: "No-show after cut-off: penalty applies, remaining nights released and refunded", parameter: "noshow.cutoff, penalty", value: "06:00 next day; first night", scope: "Property", mode: "Always on" },
      { id: "BR-BK-085", rule: "Refunds to the original payment method, initiated within N business days", parameter: "refund.initiate_days", value: "1", scope: "Tenant", mode: "Always on" },
      { id: "BR-BK-086", rule: "Credit voucher instead of a refund, worth X% of the refundable amount", parameter: "voucher.bonus_pct, valid_months", value: "110%, 12 months", scope: "Tenant", mode: "Toggle" },
      { id: "BR-BK-088", rule: "Waiver events declared for a destination and dates waive penalties", parameter: "waiver.events", value: "None declared", scope: "Tenant", mode: "Toggle" },
      { id: "BR-BK-090", rule: "Penalty and refund read back or shown; explicit agreement; cancellation number issued", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
    ],
  },
  {
    title: "Communications",
    rows: [
      { id: "BR-BK-100", rule: "Transactional messages need WhatsApp opt-in; promotional ones need marketing consent", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-BK-101", rule: "Quiet hours in the guest's local time; disruption messages exempt", parameter: "comms.quiet_hours", value: "21:00–08:00", scope: "Tenant", mode: "Always on" },
      { id: "BR-BK-102", rule: "At most one outbound AI call per guest per day (except disruption, arrival check)", parameter: "comms.max_calls_day", value: "1", scope: "Tenant", mode: "Always on" },
      { id: "BR-BK-103", rule: "Unanswered calls retried, then a WhatsApp 'we tried to reach you'", parameter: "call.retry_count, retry_gap_min", value: "2, 60 min", scope: "Tenant", mode: "Always on" },
      { id: "BR-BK-106", rule: "Caller verified (booking phone, or reference + last name) before booking details", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-BK-118", rule: "AI disclosure in the opening of every call", parameter: "call.ai_disclosure", value: "On", scope: "Country", mode: "Always on" },
    ],
  },
  {
    title: "Concierge outreach (Journey B)",
    rows: [
      { id: "BR-BK-111", rule: "Eligibility: first leg N hours to M days ahead; not contacted; destination covered; not opted out", parameter: "concierge.min_hours_before, max_days_before", value: "48 h, 60 days", scope: "Campaign", mode: "Always on" },
      { id: "BR-BK-112", rule: "Promotional outreach needs marketing consent and a do-not-call registry check", parameter: "concierge.dnc_registries", value: "NCPR, US DNC, UK TPS", scope: "Country", mode: "Always on" },
      { id: "BR-BK-113", rule: "Channel decision: voice → WhatsApp → email → SMS, with the reason logged", parameter: "concierge.channel_order", value: "Voice first", scope: "Campaign", mode: "Always on" },
      { id: "BR-BK-114", rule: "First attempt within N hours of the trigger, inside calling hours", parameter: "concierge.first_attempt_h", value: "24 h", scope: "Campaign", mode: "Always on" },
      { id: "BR-BK-115", rule: "Voice attempts: up to N over M days, then the next channel", parameter: "concierge.voice_attempts", value: "3 over 2 days", scope: "Campaign", mode: "Always on" },
      { id: "BR-BK-119", rule: "Destination questions answered only from the curated knowledge base", parameter: "concierge.kb_max_age_days", value: "90", scope: "Tenant", mode: "Always on" },
    ],
  },
];
