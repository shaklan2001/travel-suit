import type { Arrival, DocCapture, DocType, GuestRec, VerifyContext } from "./prearrival-engine";

/** Sample book, aligned to the suite clock (8 Oct 2026, 10:00). */

const okDoc = (type: DocType, masked: string, name: string, dob: string, expiry: string | null = null, authenticity = 0.94): DocCapture => ({
  type,
  numberMasked: masked,
  expiry,
  nameOnDoc: name,
  dob,
  authenticity,
  imageOk: true,
  attempts: 1,
});

export const ARRIVALS: Arrival[] = [
  {
    ref: "GBF3K9AB",
    kind: "stay",
    title: "Sea Breeze Resort, Goa",
    place: "Goa",
    leadGuest: "Priya Menon",
    phone: "+91 98XXX X4410",
    language: "English",
    arrive: "2026-10-09",
    depart: "2026-10-12",
    bookedAt: "2026-09-14T11:20",
    party: "2 adults",
    currency: "INR",
    balanceDue: 21400,
    balancePaid: true,
    window: "2–6 pm",
    transport: "Self drive",
    guestsConfirmed: true,
    prefs: "Twin beds, anniversary",
    addonsOffered: true,
    addonsAccepted: ["Late checkout"],
    checkinTime: "14:00",
    guests: [
      { name: "Priya Menon", age: 34, nationality: "IN", foreign: false, verification: "verified", doc: okDoc("National ID", "XXXX-XXXX-2208", "Priya Menon", "1992-03-11") },
      { name: "Arjun Menon", age: 36, nationality: "IN", foreign: false, verification: "review_passed", doc: okDoc("Passport", "XXXXX4417", "Arjun K Menon", "1990-07-02", "2031-05-19", 0.9) },
    ],
  },
  {
    ref: "GBR7V2PA",
    kind: "stay",
    title: "Lakeview Palace, Udaipur",
    place: "Udaipur",
    leadGuest: "Sanjay Kulkarni",
    phone: "+91 98XXX X7731",
    language: "Hindi",
    arrive: "2026-10-20",
    depart: "2026-10-23",
    bookedAt: "2026-09-21T16:05",
    party: "2 adults",
    currency: "INR",
    balanceDue: 34692,
    balancePaid: false,
    balanceDueDate: "6 Oct (overdue)",
    guestsConfirmed: true,
    addonsOffered: false,
    addonsAccepted: [],
    checkinTime: "14:00",
    note: "Balance is overdue and the booking auto-cancels today unless paid. Pre-arrival messages pause until the Booking desk resolves it.",
    guests: [
      { name: "Sanjay Kulkarni", age: 44, nationality: "IN", foreign: false, verification: "not_started" },
      { name: "Neha Kulkarni", age: 41, nationality: "IN", foreign: false, verification: "not_started" },
    ],
  },
  {
    ref: "GBX7K2QM",
    kind: "stay",
    title: "Sea Breeze Resort, Goa",
    place: "Goa",
    leadGuest: "Rohit Sharma",
    phone: "+91 98XXX X1188",
    language: "English",
    arrive: "2026-10-20",
    depart: "2026-10-23",
    bookedAt: "2026-09-02T11:20",
    party: "2 adults + 1 child (8)",
    currency: "INR",
    balanceDue: 27671,
    balancePaid: true,
    guestsConfirmed: true,
    addonsOffered: false,
    addonsAccepted: [],
    checkinTime: "14:00",
    note: "The online check-in link goes out on 13 Oct (A − 7). The balance was paid early, so there are no payment reminders.",
    guests: [
      { name: "Rohit Sharma", age: 36, nationality: "IN", foreign: false, verification: "not_started" },
      { name: "Anita Sharma", age: 34, nationality: "IN", foreign: false, verification: "not_started" },
      { name: "Aarav Sharma", age: 8, nationality: "IN", foreign: false, verification: "not_started", note: "Under 18, not verified" },
    ],
  },
  {
    ref: "GBH5N2LC",
    kind: "stay",
    title: "Hillcrest Lodge, Munnar",
    place: "Munnar",
    leadGuest: "Neeraj Kapoor",
    phone: "+91 98XXX X9042",
    language: "English",
    arrive: "2026-10-10",
    depart: "2026-10-13",
    bookedAt: "2026-09-28T09:40",
    party: "2 adults",
    currency: "INR",
    balanceDue: 18200,
    balancePaid: true,
    window: "Before 2 pm",
    guestsConfirmed: true,
    addonsOffered: true,
    addonsAccepted: [],
    checkinTime: "14:00",
    guests: [
      { name: "Neeraj Kapoor", age: 39, nationality: "IN", foreign: false, verification: "needs_review", doc: okDoc("Passport", "XXXXX8821", "Neeraj K. Kapoor", "1987-01-17", "2032-02-10", 0.93) },
      { name: "Ritika Kapoor", age: 37, nationality: "IN", foreign: false, verification: "verified", doc: okDoc("National ID", "XXXX-XXXX-6012", "Ritika Kapoor", "1989-06-24") },
    ],
  },
  {
    ref: "GBD8Q4RS",
    kind: "stay",
    title: "Harbourline Hotel, Mumbai",
    place: "Mumbai",
    leadGuest: "David Collins",
    phone: "+44 7700 XXX 218",
    language: "English",
    arrive: "2026-10-09",
    depart: "2026-10-12",
    bookedAt: "2026-09-10T18:02",
    party: "2 adults",
    currency: "INR",
    balanceDue: 0,
    balancePaid: true,
    window: "Before 2 pm",
    transport: "Airport transfer",
    guestsConfirmed: true,
    addonsOffered: true,
    addonsAccepted: ["Airport transfer"],
    checkinTime: "14:00",
    note: "Foreign guests: an arrival report (Form C) is due within 24 hours of check-in. Emily's passport expires before the last night, so she verifies at the desk with another valid document.",
    guests: [
      { name: "David Collins", age: 45, nationality: "GB", foreign: true, verification: "verified", doc: okDoc("Passport", "XXXXX6403", "David Collins", "1981-11-30", "2030-08-14", 0.96) },
      { name: "Emily Collins", age: 43, nationality: "GB", foreign: true, verification: "failed", doc: okDoc("Passport", "XXXXX6404", "Emily Collins", "1983-04-09", "2026-10-02", 0.95) },
    ],
  },
  {
    ref: "GBL6P1ZT",
    kind: "stay",
    title: "Sea Breeze Resort, Goa",
    place: "Goa",
    leadGuest: "Meera Joshi",
    phone: "+91 98XXX X3367",
    language: "English",
    arrive: "2026-10-11",
    depart: "2026-10-14",
    bookedAt: "2026-10-01T20:15",
    party: "1 adult",
    currency: "INR",
    balanceDue: 0,
    balancePaid: true,
    window: "After 10 pm (about 01:00)",
    transport: "Airport transfer",
    guestsConfirmed: true,
    prefs: "Quiet room",
    addonsOffered: true,
    addonsAccepted: ["Airport transfer"],
    checkinTime: "14:00",
    note: "Late arrival (about 01:00): the night desk is informed and the arrival check call is suppressed.",
    guests: [{ name: "Meera Joshi", age: 31, nationality: "IN", foreign: false, verification: "verified", doc: okDoc("Aadhaar", "XXXX-XXXX-4417", "Meera Joshi", "1995-08-21") }],
  },
  {
    ref: "GBU2Y7WE",
    kind: "stay",
    title: "Hillcrest Lodge, Munnar",
    place: "Munnar",
    leadGuest: "Kabir Anand",
    phone: "+91 98XXX X5509",
    language: "English",
    arrive: "2026-10-12",
    depart: "2026-10-14",
    bookedAt: "2026-10-06T22:30",
    party: "1 adult",
    currency: "INR",
    balanceDue: 9600,
    balancePaid: false,
    balanceDueDate: "12 Oct, at the property",
    guestsConfirmed: true,
    addonsOffered: false,
    addonsAccepted: [],
    checkinTime: "14:00",
    note: "The lead guest is 17, under the property's minimum check-in age of 18. Flagged to the front desk before arrival. Booked 4 days before arrival, so earlier touchpoints were combined into one message.",
    guests: [{ name: "Kabir Anand", age: 17, nationality: "IN", foreign: false, verification: "not_started", note: "Minor lead guest" }],
  },
  {
    ref: "GBP4T8DX",
    kind: "package",
    title: "Dubai holiday · 6 nights with flights",
    place: "Dubai",
    destination: "Dubai",
    leadGuest: "Vivek Malhotra",
    phone: "+91 98XXX X2201",
    language: "English",
    arrive: "2026-11-14",
    depart: "2026-11-14",
    returnDate: "2026-11-20",
    bookedAt: "2026-09-26T13:00",
    party: "2 adults",
    currency: "EUR",
    balanceDue: 1500,
    balancePaid: false,
    balanceDueDate: "15 Oct",
    guestsConfirmed: true,
    addonsOffered: false,
    addonsAccepted: [],
    checkinTime: "15:00",
    supplierDeadline: "2026-10-12",
    flightArrival: "2026-11-14T09:10",
    note: "Airline ticketing deadline is 12 Oct. The documents request went out on 5 Oct. One traveller has not submitted yet; the reminder goes out on 9 Oct, with a call on 11 Oct.",
    guests: [],
    travellers: [
      { name: "Vivek Malhotra", passportExpiry: "2031-04-22", nameOnTicket: "Vivek Malhotra", nameOnPassport: "Vivek Malhotra", submitted: true },
      { name: "Sonia Malhotra", passportExpiry: null, nameOnTicket: "Sonia Malhotra", nameOnPassport: null, submitted: false },
    ],
  },
  {
    ref: "GBP9R6KN",
    kind: "package",
    title: "Singapore and Bali · 8 nights with flights",
    place: "Singapore",
    destination: "Singapore",
    leadGuest: "Ananya Iyer",
    phone: "+91 98XXX X8870",
    language: "English",
    arrive: "2026-11-02",
    depart: "2026-11-02",
    returnDate: "2026-11-10",
    bookedAt: "2026-08-30T10:30",
    party: "2 adults + 1 child",
    currency: "EUR",
    balanceDue: 2100,
    balancePaid: true,
    guestsConfirmed: true,
    addonsOffered: true,
    addonsAccepted: ["Travel insurance"],
    checkinTime: "15:00",
    supplierDeadline: "2026-10-09",
    flightArrival: "2026-11-02T07:50",
    note: "Deadline is tomorrow. Two issues are open: one passport is valid for under six months after the return date, and the ticket name is missing a surname part.",
    guests: [],
    travellers: [
      { name: "Ananya Iyer", passportExpiry: "2030-09-01", nameOnTicket: "Ananya Iyer", nameOnPassport: "Ananya Iyer", submitted: true },
      { name: "Rahul Iyer", passportExpiry: "2027-02-14", nameOnTicket: "Rahul Iyer", nameOnPassport: "Rahul Iyer", submitted: true },
      { name: "Diya Iyer", passportExpiry: "2032-06-30", nameOnTicket: "Diya Iyer", nameOnPassport: "Diya Iyer Nair", submitted: true },
    ],
  },
];

/** Context for checks, by property country (India here). */
export function contextFor(arrival: Arrival, guest: GuestRec): VerifyContext {
  const allowed = guest.foreign ? ["Passport"] : ["National ID", "Passport", "Driving licence", "Aadhaar"];
  return {
    bookingName: guest.name,
    lastNight: addNight(arrival.depart),
    allowedDocs: allowed,
    minAge: 18,
    faceEnabled: false,
    passport: guest.foreign,
  };
}

function addNight(depart: string): string {
  // Last night of the stay is the night before departure.
  const [y, m, d] = depart.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d - 1));
  return date.toISOString().slice(0, 10);
}

/* ---------- review queue: reason codes ---------- */

export const REVIEW_REASONS = {
  approve: ["Name variant accepted", "Document verified manually", "Duplicate explained"],
  reject: ["Document not genuine", "Name does not match", "Document expired"],
};

/* ---------- authority reports ---------- */

export interface AuthorityReport {
  id: string;
  country: string;
  report: string;
  guest: string;
  booking: string;
  due: string;
  mode: "API" | "File" | "Manual";
  status: "queued" | "filed" | "due";
}

export const AUTHORITY_REPORTS: AuthorityReport[] = [
  { id: "AR-2041", country: "India", report: "Foreign guest arrival (Form C)", guest: "David Collins", booking: "GBD8Q4RS", due: "10 Oct, 14:00", mode: "API", status: "queued" },
  { id: "AR-2042", country: "India", report: "Foreign guest arrival (Form C)", guest: "Emily Collins", booking: "GBD8Q4RS", due: "10 Oct, 14:00", mode: "API", status: "due" },
];

/* ---------- rule reference (sections 6 to 8) ---------- */

export interface PaRuleRow {
  id: string;
  rule: string;
  parameter: string;
  value: string;
  scope: string;
  mode: "Fixed" | "Always on" | "Toggle";
}

export const PA_RULE_SECTIONS: { title: string; rows: PaRuleRow[] }[] = [
  {
    title: "Pre-arrival journey",
    rows: [
      { id: "BR-PA-010", rule: "Every confirmed booking gets the readiness checklist; tasks that do not apply are left out", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-011", rule: "Touchpoint schedule counted back from arrival or departure in local time", parameter: "prearrival.touchpoints", value: "A − 7, A − 3, A − 2, A − 1 18:00", scope: "Property, package", mode: "Toggle" },
      { id: "BR-PA-012", rule: "A touchpoint is skipped if its tasks are done; it never repeats a request already answered", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-013", rule: "Late bookings get one combined message after confirmation; no call under N hours to arrival", parameter: "prearrival.late_booking_call_min_h", value: "24 h", scope: "Property", mode: "Always on" },
      { id: "BR-PA-014", rule: "At most one pre-arrival AI call per booking per day, only when tasks remain open", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-015", rule: "Balance uses the Booking rules and the WhatsApp payment link", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-016", rule: "Arrivals after the late-arrival time are flagged to the desk; the no-show call is suppressed", parameter: "arrival.late_time", value: "22:00", scope: "Property", mode: "Always on" },
      { id: "BR-PA-017", rule: "Guest count changes are modifications under the Booking rules, never silent edits", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-018", rule: "Preferences are requests, not guarantees; the guest is told so", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
    ],
  },
  {
    title: "Add-ons and packages",
    rows: [
      { id: "BR-PA-019", rule: "Up to N add-on offers per touchpoint, chosen from the property list by context", parameter: "addons.max_per_touchpoint", value: "3", scope: "Property", mode: "Toggle" },
      { id: "BR-PA-020", rule: "Early check-in and late checkout: sold as guaranteed only when the PMS shows the room free", parameter: "addons.early_guaranteed_check", value: "On", scope: "Property", mode: "Toggle" },
      { id: "BR-PA-021", rule: "Accepted add-ons are modifications, priced, consented and paid by link before confirming", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-022", rule: "Incidentals pre-authorisation by payment link, released after checkout", parameter: "incidentals.preauth_per_night", value: "Off", scope: "Property", mode: "Toggle" },
      { id: "BR-PA-023", rule: "Transfer pickup is flight arrival + buffer; driver details sent N hours before", parameter: "transfer.pickup_buffer_min, transfer.driver_details_h", value: "45 min, 3 h", scope: "Package", mode: "Always on" },
      { id: "BR-PA-024", rule: "Flight check-in reminder when the airline's online check-in opens", parameter: "flight.checkin_reminder", value: "On", scope: "Package", mode: "Toggle" },
      { id: "BR-PA-025", rule: "Readiness: Ready, Almost ready (only optional tasks open), Action needed (balance, verification or documents open)", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
    ],
  },
  {
    title: "Who is verified and with what",
    rows: [
      { id: "BR-PA-030", rule: "Every guest aged N or over is verified", parameter: "verification.min_age", value: "18", scope: "Country", mode: "Always on" },
      { id: "BR-PA-031", rule: "Accepted documents by country and nationality group", parameter: "verification.documents", value: "Domestic: national ID, passport, driving licence; foreign: passport", scope: "Country", mode: "Always on" },
      { id: "BR-PA-032", rule: "Extra pages for foreign nationals where required (visa, entry stamp)", parameter: "verification.foreign_extra", value: "Per country", scope: "Country", mode: "Always on" },
      { id: "BR-PA-033", rule: "Registration card fields and digital signature", parameter: "registration.fields", value: "Name, nationality, address, date of birth, purpose of visit, signature", scope: "Country", mode: "Always on" },
      { id: "BR-PA-034", rule: "Minimum check-in age for the lead guest; under it the booking is flagged to the desk", parameter: "checkin.min_age", value: "18", scope: "Property", mode: "Always on" },
    ],
  },
  {
    title: "Automated checks and decisions",
    rows: [
      { id: "BR-PA-040", rule: "Image quality: readable, no blur or glare, all corners visible", parameter: "—", value: "—", scope: "—", mode: "Always on" },
      { id: "BR-PA-041", rule: "Data extraction: MRZ, barcode or text read and consistent", parameter: "—", value: "—", scope: "—", mode: "Always on" },
      { id: "BR-PA-042", rule: "Authenticity score at or above the threshold", parameter: "verification.auth_threshold", value: "0.80", scope: "Tenant", mode: "Always on" },
      { id: "BR-PA-043", rule: "Expiry valid on the last night; passports for packages valid N months after return", parameter: "verification.passport_validity_months", value: "6", scope: "Country", mode: "Always on" },
      { id: "BR-PA-044", rule: "Name match: exact passes, similarity at or above the threshold goes to review, below fails", parameter: "verification.name_match_threshold", value: "0.85", scope: "Tenant", mode: "Always on" },
      { id: "BR-PA-045", rule: "Age from date of birth at or above the minimum", parameter: "—", value: "—", scope: "—", mode: "Always on" },
      { id: "BR-PA-046", rule: "Document type allowed for the declared nationality", parameter: "—", value: "—", scope: "—", mode: "Always on" },
      { id: "BR-PA-047", rule: "Face match with liveness, only with consent", parameter: "verification.face_enabled, verification.face_threshold", value: "Off, 0.85", scope: "Property", mode: "Toggle" },
      { id: "BR-PA-048", rule: "Same document on an overlapping stay goes to review", parameter: "—", value: "—", scope: "—", mode: "Always on" },
      { id: "BR-PA-049", rule: "Watch-list checks only where required by law, through the authority's own interface", parameter: "verification.watchlist", value: "Off", scope: "Country", mode: "Toggle" },
      { id: "BR-PA-050", rule: "All pass: verified. Any review band or duplicate: needs review. Any hard failure: failed", parameter: "verification.review_band", value: "Authenticity 0.60–0.79", scope: "Tenant", mode: "Always on" },
      { id: "BR-PA-051", rule: "The guest can recapture up to N times before failure", parameter: "verification.max_attempts", value: "3", scope: "Tenant", mode: "Always on" },
      { id: "BR-PA-052", rule: "A reviewer decides within N hours, and always before arrival", parameter: "verification.review_sla_h", value: "4 h", scope: "Property", mode: "Always on" },
      { id: "BR-PA-053", rule: "Reviewers see images, extracted data, checks and reasons; every decision carries a reason code and is audited", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-054", rule: "A guest with failed or expired verification is never refused a stay; they verify at the desk", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-055", rule: "At the desk the agent checks the physical ID against the verified record; a mismatch blocks key issue until a manager resolves it", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-056", rule: "The guest is never told the exact reason for an authenticity failure", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
    ],
  },
  {
    title: "Privacy, retention and reporting",
    rows: [
      { id: "BR-PA-060", rule: "Notice and consent before any capture, recorded with time and version", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-061", rule: "Face match needs a separate explicit opt-in; without it verification continues", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-062", rule: "Data minimisation: only fields the country rules require are stored", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-063", rule: "IDs that must not be stored in full are masked at capture", parameter: "verification.masked_ids", value: "Aadhaar: last 4", scope: "Country", mode: "Always on" },
      { id: "BR-PA-064", rule: "Images and selfies encrypted at rest in the client's region; every view is logged", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-065", rule: "Selfies deleted N days after checkout; documents kept as long as local law requires, then deleted", parameter: "retention.selfie_days, retention.document_by_country", value: "1, per country", scope: "Country", mode: "Always on" },
      { id: "BR-PA-066", rule: "Guests can ask for access or deletion; deletion is honoured except where the law requires keeping the record", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
      { id: "BR-PA-067", rule: "Authority reports prepared from verified data at check-in and filed by API, file or manually", parameter: "authority.reports", value: "Per country", scope: "Country", mode: "Toggle" },
      { id: "BR-PA-068", rule: "A report not filed N hours before its deadline alerts the front office manager and compliance", parameter: "alert_before_deadline_h", value: "6 h", scope: "Property", mode: "Always on" },
      { id: "BR-PA-069", rule: "ID images are never sent over WhatsApp, email or SMS; guests who do are sent to the secure link and the photo is deleted", parameter: "—", value: "—", scope: "—", mode: "Fixed" },
    ],
  },
];
