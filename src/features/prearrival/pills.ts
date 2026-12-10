import type { GuestRec, Readiness } from "../../data/prearrival-engine";

export function readinessPill(r: Readiness): string {
  return r === "ready" ? "status-pill ok" : r === "almost" ? "status-pill warn" : "status-pill critical";
}

export function verifPill(state: GuestRec["verification"]): string {
  if (state === "verified" || state === "review_passed" || state === "desk_verified") {
    return "status-pill ok";
  }
  if (state === "needs_review" || state === "submitted" || state === "in_progress") {
    return "status-pill warn";
  }
  if (state === "failed" || state === "expired") {
    return "status-pill critical";
  }
  return "status-pill";
}
