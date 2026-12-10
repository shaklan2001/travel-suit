"use client";

import { useState } from "react";
import { bundleCheck, CATALOGUE, departurePlan, earlyArrival, money, STAGE_LABELS, upgradePrice, UP_RULES } from "../../data/upsell-engine";

const RULES: { id: string; rule: string; value: string; mode: "Fixed" | "Always on" | "Toggle" }[] = [
  { id: "BR-UP-000", rule: "Enabled per property and package product; each offer and touchpoint can be switched off", value: "–", mode: "Toggle" },
  { id: "BR-UP-010", rule: "Only confirmed bookings with the payment due received get offers", value: "–", mode: "Fixed" },
  { id: "BR-UP-011", rule: "No offers during an open complaint or L3+ escalation, open disruption, past-due balance, or a change in progress", value: "–", mode: "Fixed" },
  { id: "BR-UP-012", rule: "Offers resume N hours after resolution, if the last reply wasn't negative", value: "24 h", mode: "Always on" },
  { id: "BR-UP-013", rule: "No offers for N days after a rating of 1 or 2", value: "7 days", mode: "Always on" },
  { id: "BR-UP-014", rule: "“No offers” guests and sales-team groups get none", value: "–", mode: "Fixed" },
  { id: "BR-UP-015", rule: "Third-party bookings only where the contract allows", value: "Per channel", mode: "Toggle" },
  { id: "BR-UP-016", rule: "Standalone offer messages need marketing consent", value: "–", mode: "Fixed" },
  { id: "BR-UP-017", rule: "Booking-related offers inside booking messages where the market allows", value: "Per market", mode: "Always on" },
  { id: "BR-UP-018", rule: "In a guest's conversation, only offers related to what they asked", value: "–", mode: "Fixed" },
  { id: "BR-UP-019", rule: "STOP, or two declines in a stay, ends offers for the stay", value: "–", mode: "Fixed" },
  { id: "BR-UP-020", rule: "Each offer has a time window relative to arrival or departure", value: "Per offer", mode: "Always on" },
  { id: "BR-UP-021", rule: "Live availability; upgrades keep N rooms of the target type free", value: "1 room", mode: "Always on" },
  { id: "BR-UP-022", rule: "Party fit: occupancy, age limits, children's offers only with children", value: "Per offer", mode: "Always on" },
  { id: "BR-UP-023", rule: "Never offer what the booking includes or the guest bought", value: "–", mode: "Fixed" },
  { id: "BR-UP-024", rule: "Loyalty benefits first; the paid offer is the next level up", value: "–", mode: "Fixed" },
  { id: "BR-UP-025", rule: "Accessibility needs limit upgrades to rooms meeting the same needs", value: "–", mode: "Fixed" },
  { id: "BR-UP-026", rule: "Rate plans can exclude offers", value: "None", mode: "Toggle" },
  { id: "BR-UP-027", rule: "Offer-carrying messages per booking: per week before arrival, per stay", value: "2, 4", mode: "Always on" },
  { id: "BR-UP-028", rule: "Insurance only via a licensed partner; alcohol only where legal and of age", value: "Per offer", mode: "Always on" },
  { id: "BR-UP-029", rule: "A declined offer is not shown for N days; shown twice without reply counts as declined", value: "14 days", mode: "Always on" },
  { id: "BR-UP-030", rule: "No standalone offer calls; at most two offers inside an existing call", value: "–", mode: "Fixed" },
  { id: "BR-UP-040", rule: "Relevance = sum of weights for matching signals", value: "As stated", mode: "Always on" },
  { id: "BR-UP-041", rule: "Rank by relevance × margin contribution; ties to the lower price", value: "–", mode: "Fixed" },
  { id: "BR-UP-042", rule: "One offer per category per touchpoint; a bundle replaces its parts", value: "–", mode: "Fixed" },
  { id: "BR-UP-044", rule: "Offers below the minimum relevance are not shown", value: "2", mode: "Always on" },
  { id: "BR-UP-045", rule: "Prices shown as totals including taxes and fees, plus per night", value: "–", mode: "Fixed" },
  { id: "BR-UP-046", rule: "Upgrade price = rate difference × factor by days to arrival, rounded down", value: "0.60 / 0.55 / 0.45 / 0.35; 0.90 at 85%+", mode: "Always on" },
  { id: "BR-UP-047", rule: "A shown price is held for N hours or until stock changes", value: "24 h", mode: "Always on" },
  { id: "BR-UP-048", rule: "Bundle at least X% below the sum of its parts", value: "15%", mode: "Always on" },
  { id: "BR-UP-049", rule: "Discounts on fixed-price offers capped", value: "30%", mode: "Always on" },
  { id: "BR-UP-050", rule: "Late checkout tiers", value: "15:00 fixed; 18:00 50% of the night", mode: "Always on" },
  { id: "BR-UP-060", rule: "Acceptance needs the total and terms read back and an explicit yes", value: "–", mode: "Fixed" },
  { id: "BR-UP-061", rule: "Before the stay: pay by WhatsApp link; in stay: room charge if the folio allows", value: "On", mode: "Toggle" },
  { id: "BR-UP-063", rule: "Offers that can't be guaranteed are sold as requests, charged on delivery", value: "–", mode: "Fixed" },
  { id: "BR-UP-064", rule: "Not delivered: full automatic refund, apology and goodwill", value: "–", mode: "Fixed" },
  { id: "BR-UP-071", rule: "Holdout group gets no offers", value: "5%", mode: "Toggle" },
  { id: "BR-UP-072", rule: "Guardrails stop experiments automatically", value: "Opt-out +50%, satisfaction −0.3", mode: "Always on" },
  { id: "BR-UP-080", rule: "Weather signals: rain at X% or more; heat above Y °C", value: "60%, 35 °C", mode: "Always on" },
  { id: "BR-UP-081", rule: "Only forecasts up to N days ahead", value: "5 days", mode: "Always on" },
  { id: "BR-UP-083", rule: "Severe-weather alert suppresses all offers and raises a disruption signal", value: "–", mode: "Fixed" },
  { id: "BR-UP-085", rule: "Early check-in when the guest reaches the hotel N hours before check-in", value: "3 h", mode: "Always on" },
  { id: "BR-UP-086", rule: "Late checkout when the pickup is N hours after checkout", value: "3 h; buffer 180 / 120 min", mode: "Always on" },
  { id: "BR-UP-087", rule: "Pickup = departure − buffer − travel, rounded down to 15 minutes", value: "–", mode: "Fixed" },
  { id: "BR-UP-089", rule: "A flight change that makes an offer pointless cancels and refunds it", value: "–", mode: "Fixed" },
];

const inputStyle = { width: "6rem", padding: "0.3rem 0.5rem", borderRadius: "0.45rem", border: "1px solid var(--line)", font: "inherit" } as const;

/** W-UP-01 Offer catalogue and W-UP-02 Rules, with pricing and timing calculators. */
export function CatalogueRules() {
  const [diff, setDiff] = useState(3500);
  const [nights, setNights] = useState(3);
  const [days, setDays] = useState(3);
  const [occ, setOcc] = useState(60);
  const [compTotal, setCompTotal] = useState(10000);
  const [bundle, setBundle] = useState(8600);
  const [landing, setLanding] = useState("10:14");
  const [travel, setTravel] = useState(45);
  const [flight, setFlight] = useState("19:30");
  const [domestic, setDomestic] = useState(true);
  const [rain, setRain] = useState(59);

  const up = upgradePrice(diff, nights, days, occ, 18, "INR");
  const bc = bundleCheck(compTotal, bundle);
  const early = earlyArrival(`2026-10-20T${landing}`, travel, "14:00");
  const dep = departurePlan(`2026-10-23T${flight}`, domestic, travel, "11:00", 9000, "INR");
  const num = (v: number, set: (n: number) => void, label: string) => <input type="number" aria-label={label} value={v} onChange={(e) => set(Number(e.target.value))} style={inputStyle} />;
  const time = (v: string, set: (s: string) => void, label: string) => <input type="time" aria-label={label} value={v} onChange={(e) => set(e.target.value)} style={inputStyle} />;

  return (
    <div className="stack">
      <section className="section">
        <h2>Pricing and timing</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rule</th>
                <th>Input</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Upgrade price (BR-UP-046)</td>
                <td>
                  Difference {num(diff, setDiff, "Rate difference per night")} × {num(nights, setNights, "Nights")} nights, {num(days, setDays, "Days to arrival")} days out, target {num(occ, setOcc, "Target occupancy")}% full
                </td>
                <td>
                  <strong>{money(up.perNight!, "INR")} a night</strong>, {money(up.total, "INR")} in total incl. 18% GST
                  <small className="bk-crit neutral">{up.workings}</small>
                </td>
              </tr>
              <tr>
                <td>Bundle price (BR-UP-048)</td>
                <td>
                  Parts {num(compTotal, setCompTotal, "Components total")} · bundle {num(bundle, setBundle, "Bundle price")}
                </td>
                <td>
                  {bc.ok ? <span className="status-pill ok">Accepted</span> : <span className="status-pill critical">Rejected</span>} {bc.discountPct}% off; needs {money(bc.max, "INR")} or less
                </td>
              </tr>
              <tr>
                <td>Early check-in (BR-UP-085)</td>
                <td>
                  Lands {time(landing, setLanding, "Landing time")} + {num(travel, setTravel, "Travel minutes")} min · check-in 14:00
                </td>
                <td>
                  Arrives {early.arrives}, {early.hoursEarly} h early: {early.offer ? "offered" : "not offered"}
                </td>
              </tr>
              <tr>
                <td>Late checkout and pickup (BR-UP-086, 087)</td>
                <td>
                  Flight {time(flight, setFlight, "Departure time")}{" "}
                  <label className="bk-check" style={{ display: "inline-flex" }}>
                    <input type="checkbox" checked={domestic} onChange={(e) => setDomestic(e.target.checked)} /> domestic
                  </label>{" "}
                  · checkout 11:00
                </td>
                <td>
                  Pickup {dep.pickup}. {dep.offer && dep.tier ? `Late checkout ${dep.tier.text.toLowerCase()}, ${money(dep.tier.price, "INR")}` : "No late checkout offer"}
                  <small className="bk-crit neutral">{dep.workings}</small>
                </td>
              </tr>
              <tr>
                <td>Rain signal (BR-UP-080)</td>
                <td>Chance of rain {num(rain, setRain, "Chance of rain")}%</td>
                <td>{rain >= UP_RULES.rainPct ? "Rain: transfers and indoor offers +2" : "No rain weight"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Offer catalogue</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Offer</th>
                <th>Stages</th>
                <th>Price</th>
                <th>Fulfilled by</th>
                <th>Relevance signals</th>
              </tr>
            </thead>
            <tbody>
              {CATALOGUE.map((o) => (
                <tr key={o.id}>
                  <td className="case-cell">{o.id}</td>
                  <td>
                    {o.name}
                    <small className="bk-crit neutral">
                      {o.group} · {o.product === "both" ? "stays and packages" : o.product === "stay" ? "stays" : "packages"}
                      {o.ageMin ? ` · ${o.ageMin}+` : ""}
                    </small>
                  </td>
                  <td>{o.stages.map((s) => STAGE_LABELS[s]).join(", ")}</td>
                  <td>
                    {o.price.kind === "fixed" ? (o.price.INR ? `${money(o.price.INR, "INR")} / ${o.price.per}` : "Promo code") : o.price.kind === "upgrade" ? "Dynamic (BR-UP-046)" : o.price.kind === "late_checkout" ? "Tiers (BR-UP-050)" : `${o.price.discountPct}% below parts`}
                    <small className="bk-crit neutral">{o.cancellation}</small>
                  </td>
                  <td>{o.fulfilment}</td>
                  <td>{o.signals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Rules</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Rule</th>
                <th>Default</th>
                <th>Mode</th>
              </tr>
            </thead>
            <tbody>
              {RULES.map((r) => (
                <tr key={r.id}>
                  <td className="case-cell">{r.id}</td>
                  <td>{r.rule}</td>
                  <td>{r.value}</td>
                  <td>
                    <span className={r.mode === "Fixed" ? "status-pill" : r.mode === "Toggle" ? "status-pill warn" : "status-pill ok"}>{r.mode}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
