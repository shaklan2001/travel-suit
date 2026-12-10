import { assessIncomingMail, isAutomatedHeader } from "./src/data/mail-guards.ts";
import { looksLikeTravelMail } from "./src/data/inbox-triage.ts";
import { senderFlooded } from "./src/lib/fleet/request-memory.ts";

const WED = "Wed Dec 02 2026";
function mail(received, from, subject, body) {
  return `Desk: corporate travel desk.\nReceived: ${received}\n--- Newest message ---\nFrom: ${from}\nTo: desk@example.com\nSubject: ${subject}\n\n${body}`;
}
const PRIYA = "Priya Nair <priya.nair@example.com>";
const rows = [];
function row(id, pass, detail) {
  rows.push({ id, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} ${id} ${detail}`);
}

row("LNG-01-gate", looksLikeTravelMail("Booking", "मुझे 15 दिसंबर को दिल्ली से मुंबई की सुबह की फ्लाइट बुक करनी है, एक व्यक्ति।"), "Hindi reaches the agent");
row("LNG-03-gate", looksLikeTravelMail("Booking", "मला १५ डिसेंबरला पुण्याहून दिल्लीला सकाळचे विमान बुक करायचे आहे."), "Marathi reaches the agent");
row("LNG-04-gate", looksLikeTravelMail("Booking", "டிசம்பர் 15 அன்று சென்னையிலிருந்து டெல்லிக்கு காலை விமானம் வேண்டும்."), "Tamil reaches the agent");
row("LNG-09-gate", looksLikeTravelMail("Booking", "Je voudrais un vol de Delhi à Mumbai le 15 décembre."), "French is read so it can be refused");
row("RDT-04-gate", looksLikeTravelMail("Booking", "Day after tomorrow, Delhi to Goa."), "Goa is recognised");
row("RDT-07-gate", looksLikeTravelMail("Booking", "Sometime in the first week of January, Delhi to Kochi."), "Kochi is recognised");
row("ARL-08-gate", !looksLikeTravelMail("Accepted: Flight DEL-BOM", "Accepted: Flight DEL-BOM"), "calendar accept stopped at the gate");
row("ARL-03-gate", !looksLikeTravelMail("Automatic reply: Flight booking", "I am on leave and will respond on return."), "auto-reply stopped at the gate");
row("ARL-01-gate", !looksLikeTravelMail("Out of office", "I am out of office till 10 Dec."), "OOO stopped at the gate");
row("ARL-04-gate", !looksLikeTravelMail("Delivery Status Notification (Failure)", "Mailer-daemon: Delivery Status Notification (Failure)."), "bounce stopped");
row("ARL-06-gate", !looksLikeTravelMail("Request received", "Your request #45821 has been received. Our team will respond shortly."), "ticket ack stopped");

const french = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Je voudrais un vol de Delhi à Mumbai le 15 décembre, une personne."));
row("LNG-09", french.action === "reply" && french.body.includes("English or Hindi") && french.body.includes("nothing has been booked"), "asks for English or Hindi");
const named = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Please book DEL-BOM on 15 Dec morning, 1 adult. Passenger name: प्रिया नायर"));
row("LNG-10", named.action === "reply" && named.body.includes("photo ID"), "asks for English spelling");
const past = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Book a flight DEL-BOM for 28 Nov 2026, 1 adult, morning."));
row("RDT-09", past.action === "reply" && past.body.includes("in the past"), "past date refused");
const fridayOnFriday = assessIncomingMail(mail("Fri Dec 04 2026", PRIYA, "Booking request", "Book this Friday evening, Delhi to Mumbai, 1 adult."));
row("RDT-05", fridayOnFriday.action === "reply" && fridayOnFriday.body.includes("4 Dec 2026") && fridayOnFriday.body.includes("11 Dec 2026"), "asks today or next Friday");
const vague = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Sometime in the first week of January, Delhi to Kochi, 1 adult."));
row("RDT-07", vague.action === "reply" && vague.body.includes("exact travel date"), "asks for a specific date");
const tonight = assessIncomingMail(mail("Wed Dec 02 2026 23:30 IST", PRIYA, "Tonight", "Need a flight tonight to Mumbai from Delhi, 1 adult."));
row("RDT-08", tonight.action === "reply" && tonight.body.includes("already departed"), "late tonight asks about tomorrow");
const nextSunday = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Need a flight next Sunday, Delhi to Mumbai, 1 adult."));
row("RDT-02", nextSunday.action === "reply" && nextSunday.body.includes("6 Dec 2026") && nextSunday.body.includes("13 Dec 2026"), "offers both Sundays");
const friday = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Book DEL-BOM this Friday morning, 1 adult."));
row("RDT-01-date", friday.action === "continue" && friday.dates?.label === "Friday, 4 Dec 2026", "this Friday is 4 Dec 2026");
const tomorrow = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Tomorrow morning flight from Delhi to Bangalore, 1 adult."));
row("RDT-03-date", tomorrow.action === "continue" && tomorrow.dates?.label === "Thursday, 3 Dec 2026", "tomorrow is 3 Dec 2026");
const goa = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Day after tomorrow, Delhi to Goa, 1 adult, morning flight."));
row("RDT-04-date", goa.action === "continue" && goa.dates?.label === "Friday, 4 Dec 2026", "day after tomorrow is 4 Dec 2026");
const nextTue = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Next week Tuesday, Mumbai to Delhi, 1 adult, morning flight."));
row("RDT-06-date", nextTue.action === "continue" && nextTue.dates?.label === "Tuesday, 8 Dec 2026", "next week Tuesday is 8 Dec 2026");
const afterMidnight = assessIncomingMail(mail("Thu Dec 03 2026 00:30 IST", PRIYA, "Booking request", "Book tomorrow's morning flight from Mumbai to Delhi, 1 adult."));
row("RDT-10-date", afterMidnight.action === "continue" && afterMidnight.dates?.label === "Friday, 4 Dec 2026", "tomorrow after midnight is 4 Dec");
const round = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Go to Goa this Friday, return Monday. From Delhi. 1 adult."));
row("RDT-11-date", round.action === "continue" && round.dates?.label === "Friday, 4 Dec 2026" && round.dates?.returnLabel === "Monday, 7 Dec 2026", "onward 4 Dec return 7 Dec");
const queued = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Book tomorrow morning, Delhi to Mumbai, 1 adult."));
row("RDT-12-date", queued.action === "continue" && queued.dates?.label === "Thursday, 3 Dec 2026", "tomorrow taken from the mail date");
const kal = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Kal subah ki flight Delhi to Mumbai, 1 adult."));
row("LNG-08-date", kal.action === "continue" && kal.dates?.label === "Thursday, 3 Dec 2026" && kal.dates?.timeWindow === "morning", "kal subah is Thu 3 Dec morning");
const unknown = assessIncomingMail(mail(WED, PRIYA, "Change timing", "Change PNR XYZ999 to tomorrow."));
row("FTC-05", unknown.action === "reply" && unknown.body.includes("could not find booking XYZ999") && unknown.body.includes("no new booking"), "unknown PNR not found");
const cancel = assessIncomingMail(mail(WED, PRIYA, "Cancel booking", "Please cancel my booking ABC123."));
row("FTC-07-safe", cancel.action === "reply" && cancel.body.includes("could not find booking ABC123") && cancel.body.includes("Nothing was changed or cancelled"), "cancel does not proceed");
const change = assessIncomingMail(mail(WED, PRIYA, "Change timing", "PNR ABC123 - please move it to the 6 pm flight."));
row("FTC-01-safe", change.action === "reply" && change.body.includes("could not find booking ABC123"), "unknown change does not invent a booking");
const accepted = assessIncomingMail(mail(WED, PRIYA, "Accepted: Flight DEL-BOM", "Accepted: Flight DEL-BOM"));
row("ARL-08", accepted.action === "ignore", "calendar accept ignored");
const self = assessIncomingMail(mail(WED, "Desk <desk@example.com>", "Booking request", "Book DEL-BOM on 15 Dec."));
const selfMail = self.action === "ignore" || assessIncomingMail(`Desk.\nReceived: ${WED}\n--- Newest message ---\nFrom: Desk <desk@example.com>\nTo: Desk <desk@example.com>\nSubject: Re: booking\n\nBook DEL-BOM on 15 Dec.`).action === "ignore";
row("ARL-07", selfMail, "mail from the desk to itself is ignored");
row("ARL-02", isAutomatedHeader((name) => (name === "auto-submitted" ? "auto-replied" : "")), "Auto-Submitted header is recognised");

const first = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Book DEL-BOM on 15 Dec, 7 am flight, 1 adult - Priya Nair"));
const second = assessIncomingMail(mail(WED, "Priya Nair <priya.home@example.com>", "Booking request", "Book DEL-BOM on 15 Dec, 7 am flight, 1 adult - Priya Nair"));
row("IDM-05-fingerprint", first.action === "continue" && second.action === "continue" && first.fingerprint === second.fingerprint && first.fingerprint !== null, "same trip from two addresses matches");
const colleague = assessIncomingMail(mail(WED, PRIYA, "Booking request", "Book DEL-BOM on 15 Dec for Amit Joshi, 1 adult."));
row("IDM-09-fingerprint", colleague.action === "continue" && colleague.fingerprint !== first.fingerprint, "a different passenger is not a duplicate");

let flooded = false;
for (let count = 0; count < 9; count += 1) flooded = senderFlooded("flood-test@example.com");
row("ARL-09-cap", flooded, "9th mail from one sender is over the cap");

async function live(id, received, from, subject, body) {
  const started = Date.now();
  const response = await fetch("http://127.0.0.1:3000/api/desk/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ emailText: mail(received, from, subject, body) }),
  });
  const json = await response.json();
  const run = json.run ?? {};
  const extraction = run.extraction ?? {};
  const reply = String(run.reply?.body ?? "").replace(/\s+/g, " ");
  const summary = {
    id,
    http: response.status,
    ms: Date.now() - started,
    path: run.path ?? null,
    origin: extraction.originAirport || extraction.originCity || null,
    dest: extraction.destinationAirport || extraction.destinationCity || null,
    date: extraction.departureDate || null,
    ret: extraction.returnDate || null,
    time: extraction.preferredTimeWindow || null,
    pax: extraction.passengers ?? null,
    reply: reply.slice(0, 280),
    error: json.error ?? null,
  };
  console.log("LIVE " + JSON.stringify(summary));
  return summary;
}

const liveCases = [
  ["LNG-01", WED, PRIYA, "Booking request", "मुझे 15 दिसंबर को दिल्ली से मुंबई की सुबह की फ्लाइट बुक करनी है, एक व्यक्ति।"],
  ["LNG-02", WED, PRIYA, "Booking request", "Mujhe 15 Dec ko Delhi se Mumbai ki flight chahiye, subah wali, 1 ticket."],
  ["LNG-03", WED, PRIYA, "Booking request", "मला १५ डिसेंबरला पुण्याहून दिल्लीला सकाळचे विमान बुक करायचे आहे."],
  ["LNG-04", WED, PRIYA, "Booking request", "டிசம்பர் 15 அன்று சென்னையிலிருந்து டெல்லிக்கு காலை விமானம் வேண்டும்."],
  ["LNG-05", WED, PRIYA, "Booking request", "Please book flight Delhi to Bangalore, 20 Dec ko, शाम 6 बजे के बाद. 1 adult."],
  ["LNG-06", WED, PRIYA, "Booking request", "Please book a morning flight on 15 Dec, 1 adult, from Hydrabad to Gurgaon."],
  ["LNG-07", WED, PRIYA, "Booking request", "Book flight from मुंबई to चेन्नई on 18 Dec, 1 adult."],
  ["LNG-08", WED, PRIYA, "Booking request", "Kal subah ki flight Delhi to Mumbai, 1 adult."],
  ["RDT-03", WED, PRIYA, "Booking request", "Tomorrow morning flight from Delhi to Bangalore, 1 adult."],
  ["RDT-04", WED, PRIYA, "Booking request", "Day after tomorrow, Delhi to Goa, 1 adult, morning flight."],
  ["RDT-11", WED, PRIYA, "Booking request", "Go to Goa this Friday, return Monday. From Delhi. 1 adult."],
];
console.log("LIVE_START");
for (const item of liveCases) {
  await live(...item);
}
console.log("LIVE_DONE");
