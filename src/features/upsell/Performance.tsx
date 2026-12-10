import { EXPERIMENTS, HOLDOUT, PERFORMANCE } from "../../data/upsell-desk";
import { money, offerById } from "../../data/upsell-engine";

/** W-UP-04 Performance and W-UP-05 Experiments. */
export function Performance() {
  return (
    <div className="stack">
      <section className="bk-strip" aria-label={PERFORMANCE.period}>
        {PERFORMANCE.kpis.map((k) => (
          <div key={k.label}>
            <strong>{k.value}</strong>
            <span>
              {k.label} · {k.note}
            </span>
          </div>
        ))}
      </section>

      <section className="section">
        <h2>By offer · {PERFORMANCE.period.toLowerCase()}</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Offer</th>
                <th>Shown</th>
                <th>Accepted and paid</th>
                <th>Take rate</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {PERFORMANCE.byOffer.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span className="case-cell">{r.id}</span> {offerById(r.id).name}
                  </td>
                  <td>{r.shown.toLocaleString("en-IN")}</td>
                  <td>{r.accepted.toLocaleString("en-IN")}</td>
                  <td>{((r.accepted / r.shown) * 100).toFixed(1)}%</td>
                  <td>{money(r.revenue, "INR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid-two" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1rem" }}>
        <section className="section">
          <h2>By stage</h2>
          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Stage</th>
                  <th>Shown</th>
                  <th>Take rate</th>
                </tr>
              </thead>
              <tbody>
                {PERFORMANCE.byStage.map((r) => (
                  <tr key={r.stage}>
                    <td>{r.stage}</td>
                    <td>{r.shown.toLocaleString("en-IN")}</td>
                    <td>{r.take}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="section">
          <h2>Why offers were held back</h2>
          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rule</th>
                  <th>Offers suppressed</th>
                </tr>
              </thead>
              <tbody>
                {PERFORMANCE.suppression.map((r) => (
                  <tr key={r.rule}>
                    <td>{r.rule}</td>
                    <td>{r.count.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="section">
        <h2>Holdout</h2>
        <p className="bk-lede">
          {HOLDOUT.pct}% of bookings get no offers, so revenue can be compared fairly. Of the last {HOLDOUT.bookings.toLocaleString("en-IN")} bookings, {HOLDOUT.holdout} were held out. Upsell revenue per booking is {money(HOLDOUT.offered, HOLDOUT.currency)} with offers against {money(HOLDOUT.holdoutRevenue, HOLDOUT.currency)} in the holdout group: {money(HOLDOUT.offered - HOLDOUT.holdoutRevenue, HOLDOUT.currency)} incremental per booking (BR-UP-071).
        </p>
      </section>

      <section className="section">
        <h2>Experiments</h2>
        {EXPERIMENTS.map((e) => (
          <article key={e.id} className="case-file" style={{ marginBottom: "1rem" }}>
            <header className="case-file-head">
              <div>
                <p className="kicker accent">
                  {e.id} · since {e.started.slice(8)} {["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(e.started.slice(5, 7))]}
                </p>
                <h2>{e.name}</h2>
              </div>
              <span className={e.status === "running" ? "status-pill ok" : "status-pill critical"}>{e.status === "running" ? "Running" : "Stopped by guardrail"}</span>
            </header>
            <p className="bk-foot" style={{ margin: 0 }}>
              {e.hypothesis} Success metric: {e.metric}. A booking stays in one arm for the whole stay.
            </p>
            <table className="bk-money">
              <thead>
                <tr>
                  <th>Arm</th>
                  <th>Allocation</th>
                  <th>Bookings</th>
                  <th>{e.metric}</th>
                  <th>Opt-out</th>
                  <th>Satisfaction</th>
                </tr>
              </thead>
              <tbody>
                {e.arms.map((a) => (
                  <tr key={a.arm}>
                    <td>{a.arm}</td>
                    <td>{a.allocation}%</td>
                    <td>{a.bookings.toLocaleString("en-IN")}</td>
                    <td>
                      {a.result} <small className="bk-crit neutral">{a.ci} (95%)</small>
                    </td>
                    <td>{a.optOut}%</td>
                    <td>{a.satisfaction}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={`bk-banner${e.status === "stopped" ? " warn" : ""}`}>{e.guardrail}</p>
          </article>
        ))}
        <p className="bk-foot">Guardrails: opt-outs more than 50% above control, or satisfaction down 0.3, stop an experiment automatically (BR-UP-072). Price tests stay within the discount limit and the upgrade factor ranges.</p>
      </section>
    </div>
  );
}
