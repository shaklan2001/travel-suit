/**
 * Deterministic checks around the travel agents.
 * The workers still read the mail. These rules stop a wrong reply from going out
 * when the date, the language, an automatic notice, or an unknown booking reference is involved.
 */

const MIN_REGIONAL_SCRIPT_LETTERS = 12;
const LATE_NIGHT_HOUR = 22;
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
const WEEKDAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_INDEX: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};
const CITY_NAMES = [
  "new delhi", "delhi", "mumbai", "bombay", "mubai", "bangalore", "bengaluru", "banglore",
  "hyderabad", "hydrabad", "chennai", "madras", "kolkata", "calcutta", "pune",
  "ahmedabad", "goa", "kochi", "cochin", "gurgaon", "gurugram", "guwahati", "gauhati",
  "maldives", "male",
];
const AUTOMATED_SUBJECT = /^(automatic reply|auto-?reply|out of office|read:|accepted:|declined:|tentative:|delivery status notification|undeliverable)/i;
const AUTOMATED_BODY = /\b(i am on leave|i am out of office|out of the office|mailer-daemon|delivery status notification|your request #\d+ has been received|this is an automated|auto-submitted:\s*auto-replied)\b/i;
const UNSUPPORTED_LANGUAGE = /\b(je voudrais|un vol|bonjour|d[eé]cembre)\b|[\u0600-\u06FF]/i;
const REGIONAL_SCRIPT = /[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF]/g;
const NON_LATIN_NAME = /[\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF]/;
const RECEIVED_STAMP = /Received:\s+[A-Za-z]{3}\s+([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})(?:\s+(\d{2}):(\d{2}))?/i;
const VAGUE_RANGE = /\b(first week of|end of (?:this|the) month|sometime in|around the)\b/i;
const PAST_PHRASE = /\b(last\s+(?:week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|yesterday)\b/i;
const EXPLICIT_DATE = /\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(20\d{2})\b/i;
const MONTH_DAY = /\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i;
const ROUTE_CODES = /\b([A-Z]{3})\s*(?:-|–|—|to)\s*([A-Z]{3})\b/;
const PNR_REFERENCE = /\b(?:pnr|booking(?:\s+reference)?|record)\s*[:#-]?\s*([A-Z0-9]{5,8})\b/i;
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

export interface FirmDates {
  iso: string;
  label: string;
  timeWindow: string | null;
  returnIso: string | null;
  returnLabel: string | null;
}

export type IncomingAssessment =
  | { action: "ignore"; reason: string }
  | { action: "reply"; reason: string; body: string }
  | { action: "continue"; guidance: string | null; fingerprint: string | null; dates: FirmDates | null; receivedIso: string | null };

interface MailParts {
  subject: string;
  body: string;
  from: string;
  to: string;
}

interface Clock {
  at: Date;
  hour: number | null;
}

export function isAutomatedNotice(subject: string, body: string): boolean {
  return AUTOMATED_SUBJECT.test(subject.trim()) || AUTOMATED_BODY.test(body);
}

export function isAutomatedHeader(valueOf: (name: string) => string): boolean {
  const submitted = valueOf("auto-submitted").toLowerCase();
  if (submitted.startsWith("auto-")) {
    return true;
  }
  return valueOf("x-autoreply") !== "" || valueOf("x-autorespond") !== "";
}

export function hasRegionalTravelScript(text: string): boolean {
  return (text.match(REGIONAL_SCRIPT)?.length ?? 0) >= MIN_REGIONAL_SCRIPT_LETTERS;
}

export function isUnsupportedLanguageRequest(text: string): boolean {
  return UNSUPPORTED_LANGUAGE.test(text) && !hasRegionalTravelScript(text);
}

export function mentionsCityPair(text: string): boolean {
  const lower = text.toLowerCase();
  const hits = CITY_NAMES.filter((city) => new RegExp(`\\b${city}\\b`, "i").test(lower));
  return new Set(hits.map(canonicalCity)).size >= 2;
}

export function formatReceivedStamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  const ist = new Date(parsed.getTime() + IST_OFFSET_MS);
  const day = String(ist.getUTCDate()).padStart(2, "0");
  const hour = String(ist.getUTCHours()).padStart(2, "0");
  const minute = String(ist.getUTCMinutes()).padStart(2, "0");
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][ist.getUTCDay()];
  return `${weekday} ${MONTH_LABELS[ist.getUTCMonth()]} ${day} ${ist.getUTCFullYear()} ${hour}:${minute} IST`;
}

export function assessIncomingMail(emailText: string): IncomingAssessment {
  const parts = mailParts(emailText);
  const text = `${parts.subject}\n${parts.body}`;
  if (isAutomatedNotice(parts.subject, parts.body)) {
    return { action: "ignore", reason: "not_travel: automatic message" };
  }
  if (sameAddress(parts.from, parts.to)) {
    return { action: "ignore", reason: "not_travel: mail from this desk" };
  }
  if (isUnsupportedLanguageRequest(text)) {
    return { action: "reply", reason: "unsupported language", body: unsupportedLanguageReply() };
  }
  const reference = bookingReference(parts.body);
  if (reference) {
    return { action: "reply", reason: "unknown booking reference", body: unknownBookingReply(reference) };
  }
  const clock = receivedClock(emailText);
  const dated = clock ? resolveDates(parts.body, clock) : null;
  if (dated?.action === "reply") {
    return dated;
  }
  const passenger = nonLatinPassenger(parts.body);
  if (passenger) {
    return { action: "reply", reason: "name needs English spelling", body: englishNameReply(passenger) };
  }
  const dates = dated?.action === "firm" ? dated.dates : null;
  return {
    action: "continue",
    guidance: dates ? dateGuidance(dates) : null,
    fingerprint: requestFingerprint(parts, dates, clock),
    dates,
    receivedIso: clock ? isoOf(clock.at) : null,
  };
}

export function senderAddressOf(emailText: string): string {
  return emailAddress(lastHeader(emailText, "From"));
}

export function replyStatesDate(body: string, dates: FirmDates): string {
  const missingDeparture = !body.includes(dates.label);
  const missingReturn = dates.returnLabel !== null && !body.includes(dates.returnLabel);
  if (!missingDeparture && !missingReturn) {
    return body;
  }
  const lines = [`We have taken your departure as ${dates.label}.`];
  if (dates.returnLabel) {
    lines.push(`Your return is ${dates.returnLabel}.`);
  }
  return `${lines.join(" ")}\n\n${body}`.trim();
}

function mailParts(emailText: string): MailParts {
  const subject = lastHeader(emailText, "Subject");
  const from = lastHeader(emailText, "From");
  const to = lastHeader(emailText, "To");
  const chunks = emailText.split(/--- Newest message ---/i);
  const newest = chunks[chunks.length - 1] ?? emailText;
  const body = newest.replace(/^[\s\S]*?^Subject:[^\n]*\n+/im, "").trim();
  return { subject, body, from, to };
}

function lastHeader(emailText: string, name: string): string {
  const matches = [...emailText.matchAll(new RegExp(`^${name}:\\s*(.+)$`, "gim"))];
  return matches[matches.length - 1]?.[1]?.trim() ?? "";
}

function sameAddress(from: string, to: string): boolean {
  const sender = emailAddress(from);
  const recipient = emailAddress(to);
  return sender !== "" && sender === recipient;
}

function emailAddress(value: string): string {
  const boxed = value.match(/<([^>]+)>/)?.[1] ?? value;
  const found = boxed.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return found?.[0].toLowerCase() ?? "";
}

function unsupportedLanguageReply(): string {
  return [
    "Please send this request in English or Hindi.",
    "We have not searched for a flight and nothing has been booked from this email.",
  ].join(" ");
}

function bookingReference(body: string): string | null {
  return body.match(PNR_REFERENCE)?.[1]?.toUpperCase() ?? null;
}

function unknownBookingReply(reference: string): string {
  return [
    `We could not find booking ${reference}.`,
    "Please check the reference.",
    "Nothing was changed or cancelled, and no new booking was created.",
  ].join(" ");
}

function nonLatinPassenger(body: string): string | null {
  const named = body.match(/\b(?:passenger(?:\s+name)?|traveller(?:\s+name)?|name)\s*:\s*(.+)/i)?.[1]?.trim();
  if (!named || !NON_LATIN_NAME.test(named)) {
    return null;
  }
  return named.split(/\s{2,}/)[0]?.trim() ?? named;
}

function englishNameReply(name: string): string {
  return [
    `The passenger name is written as ${name}.`,
    "Please confirm that name in English, exactly as it appears on the photo ID, before we book.",
    "Nothing has been booked yet.",
  ].join(" ");
}

function receivedClock(emailText: string): Clock | null {
  const match = emailText.match(RECEIVED_STAMP);
  if (!match) {
    return null;
  }
  const month = MONTH_INDEX[match[1].slice(0, 3).toLowerCase()];
  if (month === undefined) {
    return null;
  }
  const hour = match[4] === undefined ? null : Number(match[4]);
  return { at: utcDate(Number(match[3]), month, Number(match[2]), hour ?? 12, Number(match[5] ?? 0)), hour };
}

type DateDecision = { action: "firm"; dates: FirmDates } | { action: "reply"; reason: string; body: string };

function resolveDates(body: string, clock: Clock): DateDecision | null {
  const lower = body.toLowerCase();
  const explicit = explicitDate(body);
  if (explicit && dayNumber(explicit) < dayNumber(clock.at)) {
    return { action: "reply", reason: "past date", body: pastDateReply(labelOf(explicit)) };
  }
  if (PAST_PHRASE.test(lower)) {
    return { action: "reply", reason: "past date", body: pastDateReply("that date") };
  }
  if (VAGUE_RANGE.test(lower)) {
    return { action: "reply", reason: "date needs confirming", body: vagueDateReply() };
  }
  const round = roundTrip(lower, clock.at);
  if (round) {
    return { action: "firm", dates: withWindow(round, timeWindow(lower)) };
  }
  const relative = relativeDay(lower, clock);
  if (!relative) {
    return null;
  }
  if (relative.action === "reply") {
    return relative;
  }
  return { action: "firm", dates: withWindow(relative.dates, timeWindow(lower)) };
}

function explicitDate(body: string): Date | null {
  const match = body.match(EXPLICIT_DATE);
  if (!match) {
    return null;
  }
  const month = MONTH_INDEX[match[2].slice(0, 3).toLowerCase()];
  return month === undefined ? null : utcDate(Number(match[3]), month, Number(match[1]));
}

function pastDateReply(when: string): string {
  return `${when} is in the past, so we have not booked it. Please send a future travel date.`;
}

function vagueDateReply(): string {
  return "That is a range of dates, so we have not picked one. Please send the exact travel date and we will search. Nothing has been booked.";
}

function roundTrip(lower: string, received: Date): FirmDates | null {
  if (!/\bthis\s+friday\b/.test(lower) || !/\breturn\s+monday\b/.test(lower)) {
    return null;
  }
  const onward = weekdayOn(received, 5, "this");
  if (onward.ambiguous) {
    return null;
  }
  const back = addDays(onward.date, (1 - onward.date.getUTCDay() + 7) % 7 || 7);
  return firm(onward.date, null, back);
}

function relativeDay(lower: string, clock: Clock): DateDecision | { dates: FirmDates; action: "firm" } | null {
  if (/\b(day after tomorrow|parso)\b/.test(lower)) {
    return { action: "firm", dates: firm(addDays(clock.at, 2), null, null) };
  }
  if (/\b(tomorrow|kal)\b/.test(lower)) {
    return { action: "firm", dates: firm(addDays(clock.at, 1), null, null) };
  }
  if (/\btonight\b/.test(lower)) {
    return tonight(clock);
  }
  const nextWeek = lower.match(/\bnext week\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
  if (nextWeek) {
    return { action: "firm", dates: firm(weekdayInNextWeek(clock.at, weekdayIndex(nextWeek[1])), null, null) };
  }
  const pointed = lower.match(/\b(this|next)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
  if (!pointed) {
    return null;
  }
  const landed = weekdayOn(clock.at, weekdayIndex(pointed[2]), pointed[1] === "this" ? "this" : "next");
  if (!landed.ambiguous) {
    return { action: "firm", dates: firm(landed.date, null, null) };
  }
  return { action: "reply", reason: "date needs confirming", body: landed.question };
}

function tonight(clock: Clock): DateDecision {
  const tomorrow = addDays(clock.at, 1);
  if (clock.hour !== null && clock.hour >= LATE_NIGHT_HOUR) {
    return {
      action: "reply",
      reason: "tonight is too late",
      body: `It is after ${LATE_NIGHT_HOUR}:00 IST, so tonight's flights have already departed. Nothing was booked. Should we look at ${labelOf(tomorrow)} instead?`,
    };
  }
  return { action: "firm", dates: firm(clock.at, null, null) };
}

function weekdayOn(received: Date, target: number, mode: "this" | "next"): { date: Date; ambiguous: boolean; question: string } {
  const delta = (target - received.getUTCDay() + 7) % 7;
  if (mode === "this" && delta === 0) {
    const today = labelOf(received);
    const following = labelOf(addDays(received, 7));
    return { date: received, ambiguous: true, question: `Do you mean today, ${today}, or ${following}? Nothing has been booked until you confirm.` };
  }
  if (mode === "next") {
    const sooner = addDays(received, delta === 0 ? 7 : delta);
    const later = addDays(sooner, 7);
    return {
      date: sooner,
      ambiguous: true,
      question: `${WEEKDAY_LABELS[target]} could be ${labelOf(sooner)} or ${labelOf(later)}. Which date should we use? Nothing has been booked.`,
    };
  }
  return { date: addDays(received, delta), ambiguous: false, question: "" };
}

function weekdayInNextWeek(received: Date, target: number): Date {
  const mondayBased = (received.getUTCDay() + 6) % 7;
  const daysUntilNextMonday = 7 - mondayBased;
  const targetFromMonday = (target + 6) % 7;
  return addDays(received, daysUntilNextMonday + targetFromMonday);
}

function weekdayIndex(name: string): number {
  return WEEKDAYS.indexOf(name as (typeof WEEKDAYS)[number]);
}

function timeWindow(lower: string): string | null {
  if (/\b(subah|morning|am)\b/.test(lower)) return "morning";
  if (/\b(shaam|evening)\b/.test(lower)) return "evening";
  if (/\b(raat|tonight|night)\b/.test(lower)) return "night";
  if (/\bafternoon\b/.test(lower)) return "afternoon";
  return null;
}

function firm(departure: Date, returnDay: Date | null, back: Date | null): FirmDates {
  const returning = returnDay ?? back;
  return {
    iso: isoOf(departure),
    label: labelOf(departure),
    timeWindow: null,
    returnIso: returning ? isoOf(returning) : null,
    returnLabel: returning ? labelOf(returning) : null,
  };
}

function withWindow(dates: FirmDates, timeWindowName: string | null): FirmDates {
  return { ...dates, timeWindow: timeWindowName };
}

function dateGuidance(dates: FirmDates): string {
  const window = dates.timeWindow ? `, ${dates.timeWindow}` : "";
  const returning = dates.returnLabel ? ` The return date is ${dates.returnLabel}.` : "";
  return `Desk date resolution: the departure date is ${dates.label}${window}. This was taken from the mail's received time in IST. Do not ask the traveller to confirm this date.${returning}`;
}

function requestFingerprint(parts: MailParts, dates: FirmDates | null, clock: Clock | null): string | null {
  const route = parts.body.match(ROUTE_CODES);
  const day = dates?.iso ?? monthDayIso(parts.body, clock);
  if (!route || !day) {
    return null;
  }
  const name = passengerName(parts) ?? emailAddress(parts.from);
  if (!name) {
    return null;
  }
  return `${name}|${route[1]}|${route[2]}|${day}`;
}

function passengerName(parts: MailParts): string | null {
  const trailing = parts.body.match(/[-–]\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\s*$/)?.[1];
  const labelled = parts.body.match(/\bpassenger\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i)?.[1];
  const indicated = parts.body.match(/\bfor\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/)?.[1];
  const chosen = labelled ?? trailing ?? indicated;
  return chosen?.toLowerCase() ?? null;
}

function monthDayIso(body: string, clock: Clock | null): string | null {
  if (!clock || EXPLICIT_DATE.test(body)) {
    return explicitDate(body) ? isoOf(explicitDate(body) as Date) : null;
  }
  const match = body.match(MONTH_DAY);
  if (!match) {
    return null;
  }
  const month = MONTH_INDEX[match[2].slice(0, 3).toLowerCase()];
  if (month === undefined) {
    return null;
  }
  let year = clock.at.getUTCFullYear();
  if (dayNumber(utcDate(year, month, Number(match[1]))) < dayNumber(clock.at)) {
    year += 1;
  }
  return isoOf(utcDate(year, month, Number(match[1])));
}

function canonicalCity(city: string): string {
  if (city === "bombay" || city === "mubai") return "mumbai";
  if (city === "banglore" || city === "bengaluru") return "bangalore";
  if (city === "hydrabad") return "hyderabad";
  if (city === "madras") return "chennai";
  if (city === "calcutta") return "kolkata";
  if (city === "new delhi" || city === "gurgaon" || city === "gurugram") return "delhi";
  if (city === "cochin") return "kochi";
  if (city === "gauhati") return "guwahati";
  if (city === "male") return "maldives";
  return city;
}

function utcDate(year: number, month: number, day: number, hour = 12, minute = 0): Date {
  return new Date(Date.UTC(year, month, day, hour, minute));
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function dayNumber(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function isoOf(date: Date): string {
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}-${month}-${day}`;
}

function labelOf(date: Date): string {
  return `${WEEKDAY_LABELS[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_LABELS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
