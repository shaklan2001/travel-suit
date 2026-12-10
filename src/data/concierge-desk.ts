import { DESK_NOW, type ServiceRequest, type Staff } from "./concierge-engine";

/** Sample property: Sea Breeze Resort, Goa. Clock: 8 Oct 2026, 10:00. */
export const PROPERTY = "Sea Breeze Resort, Goa";

export const ROSTER: Staff[] = [
  { name: "Meena Naik", role: "HK attendant", dept: "HK", zones: ["Floor 2", "Floor 3"], skills: [], languages: ["English", "Hindi", "Konkani"], onDuty: true, open: 2 },
  { name: "Savita Gawde", role: "HK attendant", dept: "HK", zones: ["Floor 4", "Floor 5"], skills: [], languages: ["English", "Hindi"], onDuty: true, open: 1 },
  { name: "Imran Shaikh", role: "Engineer", dept: "ENG", zones: ["Floor 3", "Floor 4"], skills: ["AC", "Electrical"], languages: ["English", "Hindi"], onDuty: true, open: 2 },
  { name: "Joel Fernandes", role: "Plumber", dept: "ENG", zones: ["Floor 1", "Floor 2", "Floor 5"], skills: ["Plumbing"], languages: ["English", "Konkani"], onDuty: true, open: 1 },
  { name: "Ravi Patil", role: "Server", dept: "FB", zones: ["Floor 1", "Floor 2", "Floor 3"], skills: [], languages: ["English", "Hindi"], onDuty: true, open: 1 },
  { name: "Neha Kamat", role: "Front desk", dept: "FO", zones: ["Lobby"], skills: [], languages: ["English", "Hindi", "Marathi"], onDuty: true, open: 0 },
  { name: "Dinesh Rane", role: "Security", dept: "SEC", zones: ["All"], skills: [], languages: ["English", "Hindi"], onDuty: true, open: 0 },
  { name: "Priya Sawant", role: "Duty manager", dept: "DM", zones: ["All"], skills: [], languages: ["English", "Hindi", "Konkani"], onDuty: true, open: 1 },
  { name: "Aditi Rao", role: "Operations lead", dept: "OPS", zones: ["All"], skills: [], languages: ["English", "Hindi", "Kannada"], onDuty: true, open: 1 },
  { name: "Lucas D'Souza", role: "Spa therapist", dept: "SPA", zones: ["Spa"], skills: [], languages: ["English"], onDuty: false, open: 0 },
];

const ev = (at: string, text: string) => ({ at, text });

export const REQUESTS: ServiceRequest[] = [
  {
    id: "REQ-4830", intent: "IN-C01", room: "305", guest: "Anil Deshpande", vip: false, language: "English", channel: "In-room phone",
    created: "2026-10-08T09:10", details: "AC not cooling. The guest tried cool mode and the display is on, so the quick check did not fix it.",
    priority: "P2", dept: "ENG", status: "in_progress", assignee: "Imran Shaikh", acceptedAt: "2026-10-08T09:12", reassignments: 0, chased: 0, sentiment: -0.2, reopened: 0,
    events: [ev("2026-10-08T09:10", "Call on the in-room phone. AI offered one quick check; not fixed. Request to ENG, P2 (6.3)."), ev("2026-10-08T09:12", "Imran accepted. Guest told: engineer within 30 minutes; may enter if out."), ev("2026-10-08T09:40", "Resolve SLA passed (30 min)."), ev("2026-10-08T09:55", "Past +50% of the SLA: raised to the duty manager (BR-CG-031).")],
  },
  {
    id: "REQ-4846", intent: "IN-B01", room: "218", guest: "Neil D'Costa", vip: false, language: "English", channel: "WhatsApp",
    created: "2026-10-08T09:52", details: "2 bath towels",
    priority: "P3", dept: "HK", status: "accepted", assignee: "Meena Naik", acceptedAt: "2026-10-08T09:54", reassignments: 0, chased: 0, sentiment: 0.2, reopened: 0,
    events: [ev("2026-10-08T09:52", "WhatsApp: “2 more towels please”. Request to HK, P3. CG-01 sent: within 20 minutes."), ev("2026-10-08T09:54", "Meena accepted. CG-02 sent.")],
  },
  {
    id: "REQ-4839", intent: "IN-B05", room: "412", guest: "Sunita Kamath", vip: false, language: "English", channel: "WhatsApp",
    created: "2026-10-08T09:30", details: "Iron and ironing board. Asked three times in 25 minutes, merged into one request.",
    priority: "P2", dept: "HK", status: "new", reassignments: 2, chased: 2, sentiment: -0.1, reopened: 0,
    events: [ev("2026-10-08T09:30", "WhatsApp: “can I get an iron?”. Request to HK, P3."), ev("2026-10-08T09:35", "Not accepted in 5 min: reassigned to Savita (1)."), ev("2026-10-08T09:41", "Guest chased. Merged into this request (BR-CG-018). Priority raised to P2."), ev("2026-10-08T09:44", "Not accepted again: reassigned (2)."), ev("2026-10-08T09:55", "Guest chased a second time: supervisor queue (L2).")],
  },
  {
    id: "REQ-4833", intent: "IN-I01", room: "120", guest: "Karan Bedi", vip: true, language: "English", channel: "WhatsApp",
    created: "2026-10-08T09:25", details: "“The room is dirty and nobody is answering. This is the worst hotel, I want a refund.” Photo attached.",
    priority: "P1", dept: "DM", status: "done", assignee: "Priya Sawant", acceptedAt: "2026-10-08T09:27", reassignments: 0, chased: 0, sentiment: -0.7, reopened: 0, attachments: ["bathroom.jpg"],
    events: [ev("2026-10-08T09:25", "Sentiment −0.70, VIP. Complaint workflow: P1 to DM and HK. AI apologised, did not discuss the refund. CG-06 sent."), ev("2026-10-08T09:27", "Priya accepted and called the guest."), ev("2026-10-08T09:50", "Room re-cleaned and moved to a sea-view room. Recovery gesture recorded: complimentary breakfast.")],
  },
  {
    id: "REQ-4842", intent: "IN-C07", room: "507", guest: "Radhika Pai", vip: false, language: "English", channel: "WhatsApp",
    created: "2026-10-08T09:44", details: "Water leaking from the ceiling above the bed. Photo attached to the request, duty manager copied.",
    priority: "P1", dept: "ENG", status: "in_progress", assignee: "Joel Fernandes", acceptedAt: "2026-10-08T09:45", reassignments: 0, chased: 0, sentiment: -0.3, reopened: 0, attachments: ["ceiling-leak.jpg"],
    events: [ev("2026-10-08T09:44", "Photo of a leak received. P1 to ENG and DM, room move offered."), ev("2026-10-08T09:45", "Joel accepted. Guest asked to move her things away from the bed.")],
  },
  {
    id: "REQ-4844", intent: "IN-D01", room: "301", guest: "Farid Khan", vip: false, language: "English", channel: "WhatsApp",
    created: "2026-10-08T09:48", details: "Club sandwich, cola. Total INR 1,180 incl. taxes. The room has no payment guarantee, so it cannot take charges.",
    priority: "P3", dept: "FB", status: "waiting_payment", reassignments: 0, chased: 0, sentiment: 0.1, reopened: 0, note: "Payment link sent on WhatsApp. The order is released to the kitchen only after payment (EX-CG-014).",
    events: [ev("2026-10-08T09:48", "Order read back with total. Room cannot take charges: payment link sent."), ev("2026-10-08T09:49", "Waiting for payment.")],
  },
  {
    id: "REQ-4838", intent: "IN-E01", room: "210", guest: "Meghna Rao", vip: false, language: "English", channel: "WhatsApp",
    created: "2026-10-08T09:36", details: "Late checkout at 14:00. The room is free that night; 14:00 is past the free limit of 12:00, so it is offered at a charge.",
    priority: "P3", dept: "FO", status: "waiting_payment", reassignments: 0, chased: 0, sentiment: 0.3, reopened: 0, note: "Offered at INR 1,500 with consent. Payment link sent.",
    events: [ev("2026-10-08T09:36", "Late checkout to 14:00 asked. Not within the free limit; room is free tonight. Offered at the property's charge."), ev("2026-10-08T09:40", "Guest accepted. Payment link sent.")],
  },
  {
    id: "REQ-4849", intent: "IN-H01", room: "Package", guest: "Mr. Nair (Kerala holiday GBP6S2VF)", vip: false, language: "English", channel: "WhatsApp",
    created: "2026-10-08T09:26", details: "Driver not at Dabolim airport. Landed 09:15. Driver name, phone and meeting point re-sent; OPS is calling the supplier.",
    priority: "P1", dept: "OPS", status: "in_progress", assignee: "Aditi Rao", acceptedAt: "2026-10-08T09:28", reassignments: 0, chased: 0, sentiment: -0.2, reopened: 0, stranded: { updateSentAt: "2026-10-08T09:30" },
    events: [ev("2026-10-08T09:26", "Flight actual arrival checked (landed 09:15). Driver details re-sent. OPS calling driver and supplier."), ev("2026-10-08T09:30", "Traveller told: driver is 10 minutes away."), ev("2026-10-08T09:45", "Still no driver, 15 minutes after the update: OPS arranges a taxi at the client's cost (6.11).")],
  },
  {
    id: "REQ-4850", intent: "IN-F01", room: "415", guest: "Ishita Rao", vip: false, language: "English", channel: "WhatsApp",
    created: "2026-10-07T23:05", details: "Massage tomorrow 17:00. Request came after the spa closed at 22:00, so it was scheduled for opening and the guest was told (CG-05).",
    priority: "P4", dept: "SPA", status: "scheduled", scheduledFor: "2026-10-08T10:30", reassignments: 0, chased: 0, sentiment: 0.4, reopened: 0, note: "Spa opens at 09:00; confirmation goes to the guest at 10:30 after the booking is checked.",
    events: [ev("2026-10-07T23:05", "Spa closed at 23:05. Scheduled for opening. CG-05 sent.")],
  },
];

/* ---------- sample conversations ---------- */

export interface Turn {
  who: "guest" | "ai" | "staff" | "system";
  text: string;
  note?: string;
}

export interface Conversation {
  id: string;
  channel: string;
  guest: string;
  stage: string;
  intents: string[];
  disposition: string;
  summary: string;
  turns: Turn[];
}

export const CONVERSATIONS: Conversation[] = [
  {
    id: "conv_01JD2K",
    channel: "WhatsApp · in stay",
    guest: "Rohit Sharma · Room 314",
    stage: "S",
    intents: ["IN-B01", "IN-A01"],
    disposition: "REQUEST_CREATED",
    summary: "Two intents in one message: towels requested, pool hours answered, one combined reply.",
    turns: [
      { who: "guest", text: "hi can i get 2 more towels and is the pool open now" },
      { who: "ai", text: "Hi Rohit! Yes, the pool is open until 8 pm. I've asked housekeeping to bring 2 towels to room 314. Expected within 20 minutes.", note: "IN-A01 answered from the fact sheet; IN-B01 request P3, HK, ack by 19:05, resolve by 19:20" },
      { who: "system", text: "Meena accepted (4 min)." },
      { who: "ai", text: "Meena from housekeeping is on it.", note: "CG-02" },
      { who: "system", text: "Meena marked done (12 min)." },
      { who: "ai", text: "Done: 2 towels delivered to room 314. Is everything OK? [Yes, thanks] [Not fixed]", note: "CG-04. No reply in 30 minutes closes it as resolved (CJ-02)" },
    ],
  },
  {
    id: "conv_01JD3A",
    channel: "In-room phone · voice",
    guest: "Anil Deshpande · Room 305",
    stage: "S",
    intents: ["IN-C01"],
    disposition: "REQUEST_CREATED",
    summary: "AC fault: one quick check, then an engineer request. Updates follow on WhatsApp.",
    turns: [
      { who: "ai", text: "Good morning, Sea Breeze Resort, this is the AI concierge. This call may be recorded. How can I help?", note: "In-room extension: room and guest known, no verification needed" },
      { who: "guest", text: "My AC isn't cooling." },
      { who: "ai", text: "I'm sorry about that. Is it set to cool mode, and is the display on?", note: "One quick check from the knowledge base, at most one attempt (6.3)" },
      { who: "guest", text: "Yes, both. Still warm." },
      { who: "ai", text: "Thanks. I've sent an engineer to room 305. They should be there within 30 minutes. May they come in if you're out?", note: "REQUEST P2, ENG, ack 5 min, resolve 30 min" },
      { who: "guest", text: "Yes, that's fine." },
      { who: "ai", text: "Anything else I can help with? I'll message you on WhatsApp when it's done. Have a good day." },
    ],
  },
  {
    id: "conv_01JD4C",
    channel: "WhatsApp · in stay",
    guest: "Karan Bedi · Room 120 (VIP)",
    stage: "S",
    intents: ["IN-I01"],
    disposition: "COMPLAINT_ESCALATED",
    summary: "Complaint with a refund demand. The AI apologised, promised nothing, and handed to the duty manager.",
    turns: [
      { who: "guest", text: "The room is dirty and nobody is answering. This is the worst hotel, I want a refund." },
      { who: "ai", text: "I'm sorry about this. I've passed it to our duty manager, Priya, who'll contact you within 10 minutes.", note: "Sentiment −0.70 ≤ −0.5: L3 at once. The AI does not discuss refunds (BR-CG-039, 056). VIP: copy to guest relations" },
      { who: "staff", text: "Priya (duty manager) called the guest, moved him to a sea-view room, and recorded a complimentary breakfast.", note: "Within L3 authority (up to one night's rate)" },
      { who: "ai", text: "Hi Karan, checking in: is everything better now? [Yes] [Not really]", note: "CG-08, 2 hours after resolution. “Not really” goes to the front office manager (L4)" },
    ],
  },
  {
    id: "conv_01JD5D",
    channel: "Voice · outside caller",
    guest: "Unknown caller",
    stage: "S",
    intents: ["IN-K01"],
    disposition: "ANSWERED",
    summary: "An outside caller asks which room a guest is in. The AI neither confirms nor denies.",
    turns: [
      { who: "guest", text: "Which room is Ms Mehta in?" },
      { who: "ai", text: "I can't share guest information, but I can pass on a message.", note: "BR-CG-051: never confirms whether a person is staying, never gives a room number" },
    ],
  },
  {
    id: "conv_01JD6E",
    channel: "WhatsApp · unknown number",
    guest: "Unverified number",
    stage: "S",
    intents: ["IN-A02"],
    disposition: "VERIFICATION_FAILED",
    summary: "Wi-Fi password asked from a number that is not on any booking. Not shared without room number and last name.",
    turns: [
      { who: "guest", text: "What's the wifi password?" },
      { who: "ai", text: "I can share the Wi-Fi details once I've confirmed your stay. What is your room number and last name?", note: "BR-CG-050" },
      { who: "guest", text: "Never mind." },
      { who: "system", text: "Closed: VERIFICATION_FAILED. No details given." },
    ],
  },
  {
    id: "conv_01JD7F",
    channel: "WhatsApp · in stay",
    guest: "Room 208",
    stage: "S",
    intents: [],
    disposition: "ANSWERED",
    summary: "The guest sends a photo of their passport. Refused and deleted; secure check-in link sent.",
    turns: [
      { who: "guest", text: "[photo: passport data page]" },
      { who: "ai", text: "Thanks, but I can't accept ID documents in chat. I've deleted the photo. Please use this secure check-in link instead.", note: "BR-CG-054, Pre-Arrival BR-PA-069: ID never travels over WhatsApp" },
    ],
  },
];

/* ---------- knowledge base (BR-CG-060 to 062) ---------- */

export interface KbEntry {
  topic: string;
  intent: string;
  answer: string;
  owner: string;
  lastReviewed: string;
  notice?: { text: string; until: string };
}

export const KB: KbEntry[] = [
  { topic: "Pool", intent: "IN-A01", answer: "The pool is open 07:00 to 20:00. Towels are at the pool desk.", owner: "Spa & wellness", lastReviewed: "2026-09-20", notice: { text: "Pool closed for maintenance until 15:00 today.", until: "2026-10-08T15:00" } },
  { topic: "Breakfast", intent: "IN-A01", answer: "Breakfast is served at The Verandah from 07:00 to 10:30. Room-service breakfast is available until 11:00.", owner: "Food & beverage", lastReviewed: "2026-09-12" },
  { topic: "Checkout and check-in", intent: "IN-A04", answer: "Check-in is from 14:00 and checkout is until 11:00. Late checkout to 12:00 is free when the room is not needed.", owner: "Front office", lastReviewed: "2026-08-30" },
  { topic: "Wi-Fi", intent: "IN-A02", answer: "Network and password are shared only with a verified in-house guest.", owner: "Engineering", lastReviewed: "2026-09-01" },
  { topic: "Spa hours", intent: "IN-A01", answer: "The spa is open 09:00 to 22:00. Bookings outside those hours are scheduled for opening.", owner: "Spa & wellness", lastReviewed: "2026-09-18" },
  { topic: "Pets", intent: "IN-A05", answer: "Small pets are welcome in garden cottages only, with a deposit.", owner: "Front office", lastReviewed: "2026-07-30" },
  { topic: "Local seafood", intent: "IN-A07", answer: "Three curated places within 3 km: a beach shack for budget grills, a family restaurant for thali, and a fine-dining option. Anything special goes to the concierge desk.", owner: "Concierge desk", lastReviewed: "2026-09-05" },
  { topic: "Gym hours", intent: "IN-A01", answer: "The gym is open 06:00 to 22:00.", owner: "Spa & wellness", lastReviewed: "2026-06-10" },
];

/* ---------- rules reference ---------- */

export interface CgRuleRow {
  id: string;
  rule: string;
  parameter: string;
  value: string;
  mode: "Fixed" | "Always on" | "Toggle";
}

export const CG_RULE_SECTIONS: { title: string; rows: CgRuleRow[] }[] = [
  {
    title: "Routing",
    rows: [
      { id: "BR-CG-010", rule: "The owner department comes from the intent library; a property can override it per intent", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-011", rule: "Assignee: staff on duty covering the zone, then fewest open requests, then the right skill", parameter: "routing.assign_order", value: "Zone, load, skill", mode: "Always on" },
      { id: "BR-CG-012", rule: "Duty rosters from the scheduling system or a weekly upload", parameter: "routing.roster_source", value: "Upload", mode: "Always on" },
      { id: "BR-CG-013", rule: "Department closed: alternate owner, or scheduled for opening, and the guest is told", parameter: "routing.after_hours", value: "Per department", mode: "Always on" },
      { id: "BR-CG-014", rule: "Requests needing more than one department create linked requests; the guest sees one", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-015", rule: "Not accepted within the acknowledge SLA: reassigned; after N reassignments, the supervisor queue", parameter: "routing.max_reassign", value: "2", mode: "Always on" },
      { id: "BR-CG-016", rule: "Staff notification: push, then WhatsApp after 1 min, then for P1 an automated call after 2 min", parameter: "routing.notify_ladder", value: "As stated", mode: "Always on" },
      { id: "BR-CG-017", rule: "VIP guests: priority plus one and a copy to guest relations", parameter: "routing.vip_copy", value: "Guest relations", mode: "Toggle" },
      { id: "BR-CG-018", rule: "Same guest, same intent within N minutes merges into the open request and counts as “guest chased”", parameter: "routing.merge_window_min", value: "30", mode: "Always on" },
      { id: "BR-CG-019", rule: "Human handovers: day to front desk or guest relations, overnight to the night manager, packages to 24/7 operations", parameter: "routing.handover_targets", value: "Per time band", mode: "Always on" },
      { id: "BR-CG-020", rule: "Handover not picked up in N minutes: callback promised within M minutes, escalated to L3", parameter: "routing.handover_accept_min, routing.callback_promise_min", value: "2, 10", mode: "Always on" },
      { id: "BR-CG-021", rule: "Updates go back on the channel the guest used; voice requests get WhatsApp updates if opted in", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-022", rule: "Contacts without a current stay route to the front office day team, never to in-house teams", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-023", rule: "Staff work in the app, on WhatsApp, or both; WhatsApp cards carry Accept, Can't take and Done", parameter: "staff.channels", value: "App + WhatsApp", mode: "Always on" },
    ],
  },
  {
    title: "Escalation",
    rows: [
      { id: "BR-CG-030", rule: "Acknowledge SLA missed after reassignments goes to L2", parameter: "–", value: "Per intent SLA", mode: "Always on" },
      { id: "BR-CG-031", rule: "Resolve SLA missed goes to L2; still open at +50% of the SLA goes to L3", parameter: "–", value: "Per intent SLA", mode: "Always on" },
      { id: "BR-CG-032", rule: "Guest chases the same request twice: priority plus one, L2", parameter: "–", value: "–", mode: "Always on" },
      { id: "BR-CG-033", rule: "Negative sentiment or complaint language: L3 at once, complaint workflow", parameter: "–", value: "Sentiment ≤ −0.5", mode: "Always on" },
      { id: "BR-CG-034", rule: "Reopened (“still not fixed”): P1, L2", parameter: "–", value: "–", mode: "Always on" },
      { id: "BR-CG-035", rule: "Any SLA miss for a VIP guest goes to L3", parameter: "–", value: "–", mode: "Always on" },
      { id: "BR-CG-036", rule: "Second maintenance request for the same room within 24 h: L3 and a room move offer", parameter: "–", value: "24 h", mode: "Always on" },
      { id: "BR-CG-037", rule: "Guest asks for a manager: L3 handover", parameter: "–", value: "–", mode: "Always on" },
      { id: "BR-CG-038", rule: "AI low confidence twice, or unknown after one clarification: human handover to the front desk", parameter: "intents.min_confidence", value: "0.6", mode: "Always on" },
      { id: "BR-CG-039", rule: "Refund, compensation or charge removal: L3. The AI never decides", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-040", rule: "Injury, legal threat, discrimination or harassment allegation, media threat: L4 and L3 at once", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-041", rule: "Emergency: security and L3 immediately, emergency line; the ladder is skipped", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-042", rule: "Package traveller stranded: operations lead if the driver is still missing 15 minutes after the update", parameter: "–", value: "15 min", mode: "Always on" },
      { id: "BR-CG-043", rule: "L2 escalations: push and WhatsApp. L3 and L4: push, WhatsApp and an automated call", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-044", rule: "Each escalation is acknowledged within N minutes, else it goes up a level", parameter: "escalation.ack_min", value: "L2 5, L3 5, L4 10", mode: "Always on" },
      { id: "BR-CG-045", rule: "The guest is told who is handling it and when they will hear back; internal reasons are never shared", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-046", rule: "Recovery gestures within authority: L3 up to one night's room rate, L4 unlimited", parameter: "recovery.authority", value: "Per level", mode: "Always on" },
      { id: "BR-CG-047", rule: "Every escalation is logged with trigger, times, holders and outcome", parameter: "–", value: "–", mode: "Fixed" },
    ],
  },
  {
    title: "Identity, privacy and what the AI must not do",
    rows: [
      { id: "BR-CG-050", rule: "In-house guests are identified by the in-room extension or the booking's mobile; sensitive topics need that, or room number plus last name", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-051", rule: "Never confirms whether a person is staying and never gives a room number", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-052", rule: "Key and safe help always involves staff checking ID in person", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-053", rule: "Card details are never taken; payments use WhatsApp payment links", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-054", rule: "Guest photos go to the request for staff; ID documents are refused and deleted", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-055", rule: "No medical, legal or safety advice beyond the property's approved safety script", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-056", rule: "No refunds, compensation, charge removals or free upgrades", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-057", rule: "No promises faster than the intent's SLA", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-058", rule: "No facts outside the knowledge base, booking, PMS, menus or outlet systems", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-059", rule: "No information about other guests, staff personal details or security arrangements", parameter: "–", value: "–", mode: "Fixed" },
    ],
  },
  {
    title: "Knowledge and intent library",
    rows: [
      { id: "BR-CG-060", rule: "Knowledge entries have an owner and a last-reviewed date", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-061", rule: "Entries not reviewed in N days are flagged to their owner; time-sensitive answers add “please check with the desk”", parameter: "kb.review_days", value: "90", mode: "Always on" },
      { id: "BR-CG-062", rule: "Temporary notices override normal answers until they expire", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-063", rule: "New or changed intents need an owner, slots, fulfilment, SLA, at least N test phrases, and approval before going live", parameter: "intents.min_test_phrases", value: "10", mode: "Always on" },
      { id: "BR-CG-064", rule: "Below the confidence threshold the AI asks a clarifying question", parameter: "intents.min_confidence", value: "0.6", mode: "Always on" },
      { id: "BR-CG-065", rule: "Unmatched messages are reviewed weekly to propose new intents", parameter: "–", value: "–", mode: "Fixed" },
      { id: "BR-CG-066", rule: "Emergency scripts, numbers, internal line and contacts are set per property before go-live and versioned", parameter: "emergency.*", value: "Must be set", mode: "Always on" },
    ],
  },
];

export const PLAYGROUND_PRESETS: { label: string; text: string; vip?: boolean; verified?: boolean; chased?: boolean }[] = [
  { label: "Two intents in one", text: "hi can i get 2 more towels and is the pool open now", verified: true },
  { label: "Unknown number asks Wi-Fi", text: "What's the wifi password?", verified: false },
  { label: "Complaint and refund", text: "The room is dirty and nobody is answering. This is the worst hotel, I want a refund!", verified: true },
  { label: "Smoke in the room", text: "I smell smoke in room 314", verified: true },
  { label: "Slipped in the bathroom", text: "I slipped in the bathroom and hurt my back", verified: true },
  { label: "Chasing for towels (VIP)", text: "Where are my towels? Still waiting", verified: true, vip: true, chased: true },
  { label: "Not understood", text: "Is the moon visible from the terrace tonight", verified: true },
];

/** Answer from the curated knowledge base. A live temporary notice overrides the normal answer (BR-CG-062). */
export function kbAnswer(intentId: string, text: string): string | null {
  const entry = KB.find((e) => e.intent === intentId && text.includes(e.topic.toLowerCase().split(" ")[0]));
  if (!entry) {
    return null;
  }
  if (entry.notice && Date.parse(entry.notice.until) > Date.parse(DESK_NOW)) {
    return `${entry.notice.text} Sorry about that.`;
  }
  return entry.answer;
}
