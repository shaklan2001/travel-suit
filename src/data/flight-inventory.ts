import type { JsonObject } from "../lib/fleet/types";

/**
 * The desk's own flight list for the demo. 2 to 7 December 2026, 50 flights on each of three routes:
 * Delhi–Mumbai, Delhi–Bengaluru, and Bengaluru–Delhi. The flight_options worker is handed the rows for
 * the requested route and day, and its answer is checked against that list.
 */

const INVENTORY_FIRST_DATE = "2026-12-02";
const INVENTORY_LAST_DATE = "2026-12-07";
/** A quoted fare within this many rupees of the listed fare still counts as right. */
const FARE_TOLERANCE_RUPEES = 50;

interface FlightPattern {
  flightNo: string;
  airline: string;
  departureTime: string;
  arrivalTime: string;
  /** Fare on 2 December. Later days add the day's offset. */
  baseFare: number;
  /** Set when the flight runs on one date only. Otherwise it runs every day of the window. */
  onlyOn?: string;
}

interface DayOffset {
  date: string;
  rupees: number;
}

const DAYS: DayOffset[] = [
  { date: "2026-12-02", rupees: 0 },
  { date: "2026-12-03", rupees: 150 },
  { date: "2026-12-04", rupees: 80 },
  { date: "2026-12-05", rupees: 220 },
  { date: "2026-12-06", rupees: 400 },
  { date: "2026-12-07", rupees: 180 },
];

interface RouteSchedule {
  origin: string;
  destination: string;
  label: string;
  patterns: FlightPattern[];
}

/** Eight flights every day, plus two that run on a single date, is 50 rows. Flight numbers differ per route. */
const ROUTES: RouteSchedule[] = [
  {
    origin: "DEL",
    destination: "BOM",
    label: "Delhi–Mumbai",
    patterns: [
      { flightNo: "6E-2047", airline: "IndiGo", departureTime: "07:15", arrivalTime: "09:25", baseFare: 4850 },
      { flightNo: "IX-6115", airline: "Air India Express", departureTime: "06:00", arrivalTime: "08:20", baseFare: 4200 },
      { flightNo: "AI-865", airline: "Air India", departureTime: "09:40", arrivalTime: "11:55", baseFare: 5620 },
      { flightNo: "UK-955", airline: "Vistara", departureTime: "10:30", arrivalTime: "12:45", baseFare: 6100 },
      { flightNo: "QP-1402", airline: "Akasa", departureTime: "12:10", arrivalTime: "14:20", baseFare: 4550 },
      { flightNo: "AI-678", airline: "Air India", departureTime: "16:15", arrivalTime: "18:30", baseFare: 5980 },
      { flightNo: "6E-5312", airline: "IndiGo", departureTime: "19:05", arrivalTime: "21:20", baseFare: 5120 },
      { flightNo: "SG-8169", airline: "SpiceJet", departureTime: "20:30", arrivalTime: "22:45", baseFare: 4490 },
      { flightNo: "6E-2194", airline: "IndiGo", departureTime: "21:40", arrivalTime: "23:55", baseFare: 4700, onlyOn: "2026-12-04" },
      { flightNo: "UK-995", airline: "Vistara", departureTime: "18:20", arrivalTime: "20:35", baseFare: 6400, onlyOn: "2026-12-05" },
    ],
  },
  {
    origin: "DEL",
    destination: "BLR",
    label: "Delhi–Bengaluru",
    patterns: [
      { flightNo: "6E-6051", airline: "IndiGo", departureTime: "06:30", arrivalTime: "09:05", baseFare: 5100 },
      { flightNo: "AI-503", airline: "Air India", departureTime: "08:00", arrivalTime: "10:40", baseFare: 6400 },
      { flightNo: "UK-811", airline: "Vistara", departureTime: "09:15", arrivalTime: "11:50", baseFare: 7200 },
      { flightNo: "QP-1351", airline: "Akasa", departureTime: "11:00", arrivalTime: "13:30", baseFare: 4900 },
      { flightNo: "SG-191", airline: "SpiceJet", departureTime: "13:40", arrivalTime: "16:15", baseFare: 4600 },
      { flightNo: "IX-1341", airline: "Air India Express", departureTime: "15:20", arrivalTime: "17:55", baseFare: 4300 },
      { flightNo: "6E-6059", airline: "IndiGo", departureTime: "18:10", arrivalTime: "20:45", baseFare: 5600 },
      { flightNo: "AI-807", airline: "Air India", departureTime: "21:00", arrivalTime: "23:35", baseFare: 6100 },
      { flightNo: "6E-6122", airline: "IndiGo", departureTime: "20:05", arrivalTime: "22:40", baseFare: 5300, onlyOn: "2026-12-04" },
      { flightNo: "UK-879", airline: "Vistara", departureTime: "17:25", arrivalTime: "20:00", baseFare: 7500, onlyOn: "2026-12-06" },
    ],
  },
  {
    origin: "BLR",
    destination: "DEL",
    label: "Bengaluru–Delhi",
    patterns: [
      { flightNo: "6E-6052", airline: "IndiGo", departureTime: "06:10", arrivalTime: "08:50", baseFare: 5000 },
      { flightNo: "AI-504", airline: "Air India", departureTime: "07:45", arrivalTime: "10:25", baseFare: 6300 },
      { flightNo: "UK-812", airline: "Vistara", departureTime: "09:55", arrivalTime: "12:30", baseFare: 7100 },
      { flightNo: "QP-1352", airline: "Akasa", departureTime: "12:20", arrivalTime: "14:55", baseFare: 4800 },
      { flightNo: "SG-192", airline: "SpiceJet", departureTime: "14:30", arrivalTime: "17:05", baseFare: 4500 },
      { flightNo: "IX-1342", airline: "Air India Express", departureTime: "16:40", arrivalTime: "19:15", baseFare: 4400 },
      { flightNo: "6E-6060", airline: "IndiGo", departureTime: "19:20", arrivalTime: "21:55", baseFare: 5700 },
      { flightNo: "AI-808", airline: "Air India", departureTime: "21:10", arrivalTime: "23:45", baseFare: 6000 },
      { flightNo: "6E-6188", airline: "IndiGo", departureTime: "05:40", arrivalTime: "08:15", baseFare: 4700, onlyOn: "2026-12-03" },
      { flightNo: "UK-880", airline: "Vistara", departureTime: "18:05", arrivalTime: "20:40", baseFare: 7600, onlyOn: "2026-12-07" },
    ],
  },
];

export interface InventoryFlight {
  flightNo: string;
  airline: string;
  date: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  fare: number;
}

export type InventoryStatus = "match" | "wrong_fare" | "wrong_time" | "not_listed";

export interface InventoryFinding {
  flightNo: string;
  status: InventoryStatus;
  detail: string;
}

export interface InventoryCheck {
  /** False when the trip is not one of the three routes on 2–7 December, so there is nothing to judge. */
  applies: boolean;
  route: string | null;
  date: string | null;
  offered: number;
  matched: number;
  findings: InventoryFinding[];
}

export const FLIGHT_INVENTORY: InventoryFlight[] = ROUTES.flatMap((route) =>
  DAYS.flatMap((day) =>
    route.patterns
      .filter((pattern) => pattern.onlyOn === undefined || pattern.onlyOn === day.date)
      .map((pattern) => ({
        flightNo: pattern.flightNo,
        airline: pattern.airline,
        date: day.date,
        origin: route.origin,
        destination: route.destination,
        departureTime: pattern.departureTime,
        arrivalTime: pattern.arrivalTime,
        fare: pattern.baseFare + day.rupees,
      })),
  ),
);

const AIRPORTS: { code: string; names: string[] }[] = [
  { code: "DEL", names: ["DELHI"] },
  { code: "BOM", names: ["MUMBAI"] },
  { code: "BLR", names: ["BANGALORE", "BENGALURU", "BENGALORE"] },
];

const inr = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;

/** "6E 2047" and "6e2047" are the same flight as "6E-2047". */
function flightKey(flightNo: string): string {
  return flightNo.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function clock(value: string): string | null {
  const match = value.match(/(\d{1,2})[:.](\d{2})/);
  if (!match) {
    return null;
  }
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function requestDate(extraction: JsonObject): string | null {
  const raw = String(extraction.departureDate ?? "");
  const iso = raw.match(/(\d{4}-\d{2}-\d{2})/);
  return iso ? iso[1] : null;
}

function airportCode(value: string): string {
  const text = value.toUpperCase();
  return AIRPORTS.find((airport) => text.includes(airport.code) || airport.names.some((name) => text.includes(name)))?.code ?? "";
}

function requestRoute(extraction: JsonObject): RouteSchedule | null {
  const origin = airportCode(String(extraction.originAirport || extraction.originCity || ""));
  const destination = airportCode(String(extraction.destinationAirport || extraction.destinationCity || ""));
  return ROUTES.find((route) => route.origin === origin && route.destination === destination) ?? null;
}

/** The rows for the requested day. Empty when the trip is outside this list. */
export function inventoryForRequest(extraction: JsonObject): InventoryFlight[] {
  const date = requestDate(extraction);
  const route = requestRoute(extraction);
  if (!date || !route || date < INVENTORY_FIRST_DATE || date > INVENTORY_LAST_DATE) {
    return [];
  }
  return FLIGHT_INVENTORY.filter((flight) => flight.date === date && flight.origin === route.origin && flight.destination === route.destination);
}

function routeLabel(extraction: JsonObject): string | null {
  return requestRoute(extraction)?.label ?? null;
}

function findingFor(option: JsonObject, listed: InventoryFlight[]): InventoryFinding {
  const flightNo = String(option.flightNo ?? "").trim() || "unknown flight";
  const listedFlight = listed.find((flight) => flightKey(flight.flightNo) === flightKey(flightNo));
  if (!listedFlight) {
    return { flightNo, status: "not_listed", detail: `${flightNo} is not in the list for this date` };
  }
  const quotedTime = clock(String(option.departureTime ?? ""));
  if (quotedTime && quotedTime !== listedFlight.departureTime) {
    return {
      flightNo,
      status: "wrong_time",
      detail: `${flightNo} leaves at ${listedFlight.departureTime}, quoted at ${quotedTime}`,
    };
  }
  const quotedFare = Number(option.fare);
  if (Number.isFinite(quotedFare) && Math.abs(quotedFare - listedFlight.fare) > FARE_TOLERANCE_RUPEES) {
    return {
      flightNo,
      status: "wrong_fare",
      detail: `${flightNo} is ${inr(listedFlight.fare)} on this date, quoted at ${inr(quotedFare)}`,
    };
  }
  return { flightNo, status: "match", detail: `${listedFlight.airline} ${listedFlight.flightNo} at ${listedFlight.departureTime}, ${inr(listedFlight.fare)}` };
}

/** Scores the worker's options against the list. Applies is false when this list does not cover the trip. */
export function checkOptionsAgainstInventory(extraction: JsonObject, options: JsonObject): InventoryCheck {
  const listed = inventoryForRequest(extraction);
  if (listed.length === 0) {
    return { applies: false, route: routeLabel(extraction), date: requestDate(extraction), offered: 0, matched: 0, findings: [] };
  }
  const offered = Array.isArray(options.options) ? (options.options as JsonObject[]) : [];
  const findings = offered.map((option) => findingFor(option, listed));
  return {
    applies: true,
    route: routeLabel(extraction),
    date: requestDate(extraction),
    offered: findings.length,
    matched: findings.filter((finding) => finding.status === "match").length,
    findings,
  };
}
