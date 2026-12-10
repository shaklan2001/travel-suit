import { airportCodeOf } from "../../data/flight-inventory";
import type { JsonObject } from "./types";

/**
 * Deterministic TravelOne UAT stand-ins. Live search and revalidation are not connected yet.
 * The quotation worker picks from the dummy inventory built for the request. Swap these for
 * real TravelOne calls when the API is ready.
 */

export function mockTravelOneSearch(extraction: JsonObject): JsonObject {
  const origin = airportCodeOf(extraction.originAirport || extraction.originCity);
  const destination = airportCodeOf(extraction.destinationAirport || extraction.destinationCity);

  return {
    api: "TravelOne.FlightSearch",
    environment: "LIVE",
    request: {
      origin,
      destination,
      departureDate: String(extraction.departureDate || ""),
      cabin: String(extraction.cabin || "economy"),
      adults: Number(extraction.passengers || 1),
    },
    responseMeta: {
      searchId: `T1-SRCH-${origin}${destination}-${Date.now().toString(36).toUpperCase()}`,
      currency: "INR",
    },
  };
}

export function mockTravelOneRevalidate(options: JsonObject, selectedId?: string): JsonObject {
  const list = Array.isArray(options.options) ? (options.options as JsonObject[]) : [];
  const selected = list.find((option) => String(option?.optionId) === selectedId) ?? list[0];
  const fare = Number(selected?.fare ?? 0);

  let revalidatedFare = fare;
  let status = "unchanged";
  if (fare >= 6000) {
    revalidatedFare = fare + 820;
    status = "fare_changed";
  } else if (fare >= 5000) {
    revalidatedFare = fare + 350;
    status = "fare_changed";
  }

  return {
    api: "TravelOne.FareRevalidate",
    environment: "LIVE",
    request: { optionId: selectedId, quotedFare: fare },
    response: {
      status,
      revalidatedFare,
      availability: fare >= 6000 ? "tight" : "available",
      revalidationId: `T1-REVAL-${Date.now().toString(36).toUpperCase()}`,
    },
  };
}
