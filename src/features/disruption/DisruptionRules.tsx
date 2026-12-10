"use client";

import { useState } from "react";
import { caseSeverity, classifyRetime, costCheck, DR_RULES, isMass, isStranded, RETIME_TEXT, SCENARIOS, SEVERITY_INFO, type Severity } from "../../data/disruption-engine";

const RULES: { id: string; rule: string; value: string; mode: "Fixed" | "Always on" | "Toggle" }[] = [
  { id: "BR-DR-010", rule: "Trusted sources (core platform, supplier API, PMS) create events; email, staff reports or news need confirmation", value: "Core platform, supplier API, PMS", mode: "Always on" },
  { id: "BR-DR-011", rule: "One event per real-world disruption: merged on flight + date, property + dates, or supplier + dates", value: "–", mode: "Fixed" },
  { id: "BR-DR-012", rule: "Flight retime: minor up to N min same day, moderate up to M min, significant above or a day change", value: "60, 180 min", mode: "Always on" },
  { id: "BR-DR-013", rule: "Day-of-travel delays re-time transfers; over N minutes raises the case to S1", value: "240 min", mode: "Always on" },
  { id: "BR-DR-014", rule: "Impact follows the dependency map: flight → transfer → first night → activities", value: "–", mode: "Fixed" },
  { id: "BR-DR-016", rule: "Severity starts at the scenario default and is raised by timing: within 24 h S1, within 72 h at least S2", value: "24 h, 72 h", mode: "Always on" },
  { id: "BR-DR-017", rule: "Work order: in destination, then time to departure, then VIP, families, special assistance", value: "As stated", mode: "Always on" },
  { id: "BR-DR-018", rule: "First-contact deadlines per severity; a miss alerts the disruption manager", value: "S1 15 min, S2 60, S3 and S4 1,440", mode: "Always on" },
  { id: "BR-DR-019", rule: "Mass mode above N affected bookings, or when declared", value: "50", mode: "Always on" },
  { id: "BR-DR-020", rule: "Mass mode outreach runs in priority waves", value: "Wave size 200", mode: "Always on" },
  { id: "BR-DR-021", rule: "An event with a waiver applies it to every matching booking", value: "–", mode: "Fixed" },
  { id: "BR-DR-022", rule: "An event closes only when all cases are resolved, closed or no action, unless a reason is given", value: "–", mode: "Fixed" },
  { id: "BR-DR-030", rule: "Alternatives are the same or better: hotel within X km, flight same cabin within ±N hours", value: "5 km, 12 h", mode: "Always on" },
  { id: "BR-DR-031", rule: "Ranking: least change in time and place, then quality, then cost", value: "–", mode: "Fixed" },
  { id: "BR-DR-032", rule: "The client absorbs price differences up to X% of the original sell price; above needs approval", value: "30% (walks: no cap)", mode: "Always on" },
  { id: "BR-DR-033", rule: "Guest-caused changes follow normal policy; DS-16 may get a goodwill waiver up to a limit", value: "One night's rate", mode: "Toggle" },
  { id: "BR-DR-034", rule: "Auto-apply only when no cost and no material change; everything else needs the guest's choice", value: "–", mode: "Fixed" },
  { id: "BR-DR-035", rule: "Options are held for the reply window, or as long as the supplier allows", value: "–", mode: "Fixed" },
  { id: "BR-DR-036", rule: "Reply deadline and default: S1 30 min → top rebooking; S2 6 h and S3 48 h → scenario default", value: "Per severity", mode: "Always on" },
  { id: "BR-DR-037", rule: "Downgrades only with consent, difference refunded", value: "–", mode: "Fixed" },
  { id: "BR-DR-038", rule: "Postpone within N months, no change fee", value: "12 months", mode: "Toggle" },
  { id: "BR-DR-039", rule: "New components booked before old ones are cancelled; never charge twice", value: "–", mode: "Fixed" },
  { id: "BR-DR-040", rule: "Knock-on components adjusted under supplier rules; disruption costs absorbed by the client", value: "–", mode: "Fixed" },
  { id: "BR-DR-041", rule: "Hotel walk: equal or better within X km, transport both ways, return offer, goodwill within authority", value: "5 km", mode: "Always on" },
  { id: "BR-DR-042", rule: "Every rebooking creates a new booking version and voucher", value: "–", mode: "Fixed" },
  { id: "BR-DR-050", rule: "Supplier, property or event disruptions: refund of affected parts, no penalty; significant change lets the traveller end the package", value: "–", mode: "Fixed" },
  { id: "BR-DR-051", rule: "If the rest can't be used without the affected part, the whole package is refundable", value: "–", mode: "Fixed" },
  { id: "BR-DR-052", rule: "Component refund = net cost + pro-rata margin share + taxes", value: "–", mode: "Fixed" },
  { id: "BR-DR-053", rule: "Components already used are not refunded", value: "–", mode: "Fixed" },
  { id: "BR-DR-054", rule: "Diminished service: X% of the affected nights' sell value per day", value: "5%", mode: "Always on" },
  { id: "BR-DR-055", rule: "Refunds start within N business days and complete within M days, whatever the supplier does", value: "1, 14", mode: "Always on" },
  { id: "BR-DR-056", rule: "Refund to the original method, or a voucher with the bonus", value: "–", mode: "Fixed" },
  { id: "BR-DR-057", rule: "Supplier recovery claims for net cost, tracked to settlement, never delaying the guest", value: "–", mode: "Fixed" },
  { id: "BR-DR-059", rule: "Refunds outside the rules need disruption manager approval", value: "–", mode: "Fixed" },
  { id: "BR-DR-070", rule: "Stranded: no onward travel or bed for the night, or an airport delay over N hours", value: "5 h", mode: "Always on" },
  { id: "BR-DR-071", rule: "Accommodation for stranded travellers up to a cap per room per night, within X km", value: "EUR 150, 15 km", mode: "Always on" },
  { id: "BR-DR-072", rule: "Meals up to a cap per person per meal window", value: "EUR 20 per 4 h", mode: "Always on" },
  { id: "BR-DR-073", rule: "Transport between airport and accommodation, up to a cap", value: "EUR 50 per trip", mode: "Always on" },
  { id: "BR-DR-074", rule: "Self-arranged care reimbursed from uploaded receipts within N days, up to the caps", value: "7 days", mode: "Always on" },
  { id: "BR-DR-076", rule: "Special assistance travellers get a human contact within 15 minutes", value: "–", mode: "Fixed" },
  { id: "BR-DR-077", rule: "Statutory passenger compensation is the airline's; rights explained, no amount promised", value: "Per market", mode: "Toggle" },
  { id: "BR-DR-078", rule: "Goodwill follows the recovery authority limits; the AI never offers it", value: "–", mode: "Fixed" },
];

/** Scenario catalogue, thresholds you can try, and the rule table. */
export function DisruptionRules() {
  const [retime, setRetime] = useState(61);
  const [dayChange, setDayChange] = useState(false);
  const [hours, setHours] = useState(23);
  const [base, setBase] = useState<Severity>("S2");
  const [delay, setDelay] = useState(301);
  const [affected, setAffected] = useState(51);
  const [altPct, setAltPct] = useState(31);

  const sev = caseSeverity(base, hours);
  const cost = costCheck(100, 100 + altPct);
  const numberInput = (value: number, set: (n: number) => void, label: string) => (
    <input type="number" value={value} aria-label={label} onChange={(e) => set(Number(e.target.value))} style={{ width: "5.5rem", padding: "0.3rem 0.5rem", borderRadius: "0.45rem", border: "1px solid var(--line)", font: "inherit" }} />
  );

  return (
    <div className="stack">
      <section className="section">
        <h2>Try the thresholds</h2>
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
                <td>Flight retime (BR-DR-012)</td>
                <td>
                  {numberInput(retime, setRetime, "Retime minutes")} min{" "}
                  <label className="bk-check" style={{ display: "inline-flex" }}>
                    <input type="checkbox" checked={dayChange} onChange={(e) => setDayChange(e.target.checked)} /> day change
                  </label>
                </td>
                <td>{RETIME_TEXT[classifyRetime(retime, dayChange)]}</td>
              </tr>
              <tr>
                <td>Severity by timing (BR-DR-016)</td>
                <td>
                  Default{" "}
                  <select value={base} onChange={(e) => setBase(e.target.value as Severity)} aria-label="Scenario default severity">
                    {(["S1", "S2", "S3", "S4"] as Severity[]).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>{" "}
                  starts in {numberInput(hours, setHours, "Hours to start")} h
                </td>
                <td>
                  <strong>{sev.severity}</strong> · first contact within {SEVERITY_INFO[sev.severity].contact}
                </td>
              </tr>
              <tr>
                <td>Stranded (BR-DR-070)</td>
                <td>Delay {numberInput(delay, setDelay, "Delay minutes")} min</td>
                <td>{isStranded(delay, false) ? "Stranded: duty of care applies" : "Not stranded"}</td>
              </tr>
              <tr>
                <td>Mass mode (BR-DR-019)</td>
                <td>{numberInput(affected, setAffected, "Bookings affected")} bookings</td>
                <td>{isMass(affected) ? "Mass mode" : "Normal handling"}</td>
              </tr>
              <tr>
                <td>Absorb cap (BR-DR-032)</td>
                <td>Alternative +{numberInput(altPct, setAltPct, "Alternative price increase")}%</td>
                <td>{cost.withinCap ? "Offered at no cost to the guest" : "Disruption manager approval needed"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Severity</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Severity</th>
                <th>Meaning</th>
                <th>First contact</th>
                <th>Contact by</th>
                <th>Reply window</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(SEVERITY_INFO) as Severity[]).map((s) => (
                <tr key={s}>
                  <td className="case-cell">{s}</td>
                  <td>{SEVERITY_INFO[s].meaning}</td>
                  <td>{SEVERITY_INFO[s].contact}</td>
                  <td>{SEVERITY_INFO[s].by}</td>
                  <td>{DR_RULES.replyMin[s] === 0 ? "–" : DR_RULES.replyMin[s] >= 60 ? `${DR_RULES.replyMin[s] / 60} h` : `${DR_RULES.replyMin[s]} min`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Scenario catalogue</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Scenario</th>
                <th>Detected from</th>
                <th>Default options</th>
                <th>Start severity</th>
              </tr>
            </thead>
            <tbody>
              {SCENARIOS.map((s) => (
                <tr key={s.id}>
                  <td className="case-cell">{s.id}</td>
                  <td>
                    {s.name}
                    <small className="bk-crit neutral">
                      {s.group} · affects {s.affects}
                    </small>
                  </td>
                  <td>{s.detected}</td>
                  <td>{s.options}</td>
                  <td>
                    {s.severity}
                    {s.severityNote ? <small className="bk-crit neutral">{s.severityNote}</small> : null}
                  </td>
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
