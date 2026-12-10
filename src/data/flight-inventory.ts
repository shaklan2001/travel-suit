import type { JsonObject } from "../lib/fleet/types";

/**
 * Stand-in flight list for the desk until TravelOne search is wired.
 * Any origin → destination + date gets a deterministic set of options so testers
 * always see fares. Swap `inventoryForRequest` for the live API later.
 */

/** A quoted fare within this many rupees of the listed fare still counts as right. */
const FARE_TOLERANCE_RUPEES = 50;

const CARRIERS = [
  { code: "6E", airline: "IndiGo", base: 4200 },
  { code: "AI", airline: "Air India", base: 5600 },
  { code: "UK", airline: "Vistara", base: 6100 },
  { code: "QP", airline: "Akasa", base: 4500 },
  { code: "SG", airline: "SpiceJet", base: 4400 },
  { code: "IX", airline: "Air India Express", base: 4100 },
] as const;

/** Departure slots the dummy board always offers. */
const DEPARTURES = ["06:30", "08:15", "10:40", "13:20", "16:05", "19:10", "21:45"] as const;

const AIRPORTS: { code: string; names: string[] }[] = [
  { code: "DEL", names: ["DELHI", "NEW DELHI"] },
  { code: "BOM", names: ["MUMBAI", "BOMBAY", "MUBAI"] },
  { code: "BLR", names: ["BANGALORE", "BENGALURU", "BANGLORE"] },
  { code: "HYD", names: ["HYDERABAD", "HYDRABAD"] },
  { code: "MAA", names: ["CHENNAI", "MADRAS"] },
  { code: "CCU", names: ["KOLKATA", "CALCUTTA"] },
  { code: "PNQ", names: ["PUNE"] },
  { code: "AMD", names: ["AHMEDABAD"] },
  { code: "GOI", names: ["GOA"] },
  { code: "COK", names: ["KOCHI", "COCHIN"] },
  { code: "GAU", names: ["GUWAHATI", "GAUHATI"] },
  { code: "MLE", names: ["MALDIVES", "MALE", "MALÉ"] },
  { code: "GGN", names: ["GURGAON", "GURUGRAM"] },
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
  /** False when origin, destination or date is missing, so there is nothing to judge. */
  applies: boolean;
  route: string | null;
  date: string | null;
  offered: number;
  matched: number;
  findings: InventoryFinding[];
}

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

export function airportCodeOf(value: unknown): string {
  const text = String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z\s]/g, " ")
    .trim();
  if (!text) {
    return "";
  }
  const known = AIRPORTS.find(
    (airport) => text === airport.code || text.includes(airport.code) || airport.names.some((name) => text.includes(name)),
  );
  if (known) {
    return known.code;
  }
  const letters = text.replace(/[^A-Z]/g, "");
  return letters.slice(0, 3);
}

function seed(origin: string, destination: string, date: string): number {
  let hash = 0;
  for (const character of `${origin}|${destination}|${date}`) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return hash;
}

function addHours(hhmm: string, hours: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (h + hours) * 60 + m;
  const wrapped = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  return `${String(Math.floor(wrapped / 60)).padStart(2, "0")}:${String(wrapped % 60).padStart(2, "0")}`;
}

/** Deterministic dummy board for the requested day. Empty only when route or date is missing. */
export function inventoryForRequest(extraction: JsonObject): InventoryFlight[] {
  const date = requestDate(extraction);
  const origin = airportCodeOf(extraction.originAirport || extraction.originCity);
  const destination = airportCodeOf(extraction.destinationAirport || extraction.destinationCity);
  if (!date || !origin || !destination || origin === destination) {
    return [];
  }

  const salt = seed(origin, destination, date);
  return DEPARTURES.map((departureTime, index) => {
    const carrier = CARRIERS[(salt + index) % CARRIERS.length];
    const flightNum = 1000 + ((salt + index * 97) % 8000);
    const fare = carrier.base + (salt % 900) + index * 180 + (date.charCodeAt(8) || 0) * 20;
    return {
      flightNo: `${carrier.code}-${flightNum}`,
      airline: carrier.airline,
      date,
      origin,
      destination,
      departureTime,
      arrivalTime: addHours(departureTime, 2 + (index % 2)),
      fare,
    };
  });
}

function routeLabel(extraction: JsonObject): string | null {
  const origin = airportCodeOf(extraction.originAirport || extraction.originCity);
  const destination = airportCodeOf(extraction.destinationAirport || extraction.destinationCity);
  if (!origin || !destination) {
    return null;
  }
  return `${origin}–${destination}`;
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
  return {
    flightNo,
    status: "match",
    detail: `${listedFlight.airline} ${listedFlight.flightNo} at ${listedFlight.departureTime}, ${inr(listedFlight.fare)}`,
  };
}

/** Scores the worker's options against the dummy board for that request. */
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

// ponytail: self-check — any city pair must yield 7 options; unknown cities still get a board
if (typeof process !== "undefined" && process.argv[1]?.endsWith("flight-inventory.ts")) {
  const sample = inventoryForRequest({
    originCity: "Guwahati",
    destinationCity: "Delhi",
    departureDate: "2026-12-20",
  });
  console.assert(sample.length === 7, "expected 7 dummy flights");
  console.assert(sample.every((f) => f.origin === "GAU" && f.destination === "DEL"), "codes");
  console.log("flight-inventory ok", sample[0]);
}
