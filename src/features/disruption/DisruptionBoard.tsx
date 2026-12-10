"use client";

import { useState } from "react";
import { CASE_STATE_LABELS, EVENTS, type CaseState } from "../../data/disruption-desk";
import { DR_RULES, fmtDate, isMass, scenarioById } from "../../data/disruption-engine";

/** Disruption board: every active event, its scope and counts, mass-mode waves, and events waiting for confirmation. */
export function DisruptionBoard() {
  const [decided, setDecided] = useState<Record<string, "confirmed" | "dismissed">>({});
  const active = EVENTS.filter((e) => e.status === "active");
  const totals = active.reduce((s, e) => s + e.affected, 0);

  return (
    <div className="stack">
      <section className="bk-strip" aria-label="Board summary">
        <div>
          <strong>{active.length}</strong>
          <span>active events</span>
        </div>
        <div>
          <strong>{totals}</strong>
          <span>bookings affected</span>
        </div>
        <div>
          <strong>{active.reduce((s, e) => s + e.inDestination, 0)}</strong>
          <span>travellers already in destination</span>
        </div>
        <div>
          <strong>{active.reduce((s, e) => s + e.specialAssistance, 0)}</strong>
          <span>need special assistance</span>
        </div>
      </section>

      {EVENTS.map((e) => {
        const scenario = scenarioById(e.scenario);
        const mass = isMass(e.affected);
        const state = decided[e.id];
        const pending = e.status === "pending_confirmation" && !state;
        return (
          <article key={e.id} className="case-file">
            <header className="case-file-head">
              <div>
                <p className="kicker accent">
                  {e.id} · {scenario.id} {scenario.name}
                </p>
                <h2>{e.title}</h2>
              </div>
              <span className={pending ? "status-pill warn" : state === "dismissed" ? "status-pill" : mass ? "status-pill critical" : "status-pill ok"}>
                {pending ? "Waiting for confirmation" : state === "dismissed" ? "Dismissed" : mass ? "Mass mode" : "Active"}
              </span>
            </header>
            <p className="bk-foot" style={{ margin: 0 }}>
              {e.source}. Scope: {e.scope}. Reported {fmtDate(e.reportedAt, true)}.{e.waiver ? " Waiver applied to every matching booking." : ""}
            </p>
            {e.note ? <p className={`bk-banner${mass ? " critical" : pending ? " warn" : ""}`}>{e.note}</p> : null}
            <div className="bk-strip">
              <div>
                <strong>{e.affected}</strong>
                <span>bookings affected</span>
              </div>
              <div>
                <strong>
                  {(["S1", "S2", "S3", "S4"] as const)
                    .filter((s) => e.bySeverity[s] > 0)
                    .map((s) => `${s} ${e.bySeverity[s]}`)
                    .join(" · ")}
                </strong>
                <span>by severity</span>
              </div>
              <div>
                <strong>{e.inDestination}</strong>
                <span>in destination</span>
              </div>
              <div>
                <strong>{e.specialAssistance}</strong>
                <span>special assistance</span>
              </div>
            </div>
            <div className="chips">
              {Object.entries(e.byState).map(([k, v]) => (
                <span key={k} className="chip">
                  {CASE_STATE_LABELS[k as CaseState] ?? k}: {v}
                </span>
              ))}
            </div>
            {e.waves ? (
              <table className="bk-money">
                <thead>
                  <tr>
                    <th>Wave</th>
                    <th>Who</th>
                    <th>Size</th>
                    <th>Reached</th>
                  </tr>
                </thead>
                <tbody>
                  {e.waves.map((w) => (
                    <tr key={w.wave}>
                      <td>{w.wave}</td>
                      <td>
                        {w.who}
                        <small className={w.status === "running" ? "bk-crit positive" : "bk-crit neutral"}>{w.status === "done" ? "Done" : w.status === "running" ? "Running now" : "Queued"}</small>
                      </td>
                      <td>{w.size}</td>
                      <td>
                        {w.reached} of {w.size}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
            {mass ? <p className="bk-foot">Above {DR_RULES.massThreshold} bookings: waves of up to {DR_RULES.waveSize} by priority, guests choose on WhatsApp, and callers affected by the event go straight to their options (BR-DR-019, 020).</p> : null}
            {pending ? (
              <div className="case-block gate active">
                <h3>Human gate · Disruption manager</h3>
                <p>The signal came from an untrusted source, so nobody is contacted until it is confirmed (BR-DR-010).</p>
                <div className="bk-options">
                  <button type="button" className="primary-button" onClick={() => setDecided({ ...decided, [e.id]: "confirmed" })}>
                    Confirm event
                  </button>
                  <button type="button" className="ghost-button" onClick={() => setDecided({ ...decided, [e.id]: "dismissed" })}>
                    Dismiss
                  </button>
                </div>
              </div>
            ) : null}
            {state === "confirmed" ? <p className="bk-banner">Confirmed. Impact assessment runs and {e.affected} cases are created; first contact within 1 hour (S2).</p> : null}
          </article>
        );
      })}
    </div>
  );
}
