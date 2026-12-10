import { LR_PERF, SEGMENTS } from "../../data/loyalty-desk";
import { fmtDate } from "../../data/loyalty-engine";

/** W-LR-02 Segments and W-LR-07 Performance. */
export function SegmentsPerformance() {
  return (
    <div className="stack">
      <section className="section">
        <h2>Lifecycle stages</h2>
        <p className="bk-foot">As of {fmtDate(LR_PERF.asOf, true)}. Guests never see these labels.</p>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Stage</th>
                <th>Guests</th>
              </tr>
            </thead>
            <tbody>
              {SEGMENTS.lifecycle.map((row) => (
                <tr key={row.stage}>
                  <td>{row.stage}</td>
                  <td>{row.count.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Month-to-month flows</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>From</th>
                <th>To</th>
                <th>Guests</th>
              </tr>
            </thead>
            <tbody>
              {SEGMENTS.flows.map((f, i) => (
                <tr key={`${f.from}-${f.to}-${i}`}>
                  <td>{f.from}</td>
                  <td>{f.to}</td>
                  <td>{f.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Value bands</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Band</th>
                <th>Guests</th>
              </tr>
            </thead>
            <tbody>
              {SEGMENTS.valueBands.map((b) => (
                <tr key={b.band}>
                  <td>{b.band}</td>
                  <td>{b.count.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Traveller types</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Guests</th>
              </tr>
            </thead>
            <tbody>
              {SEGMENTS.travellerTypes.map((t) => (
                <tr key={t.type}>
                  <td>{t.type}</td>
                  <td>{t.count.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>KPIs</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>KPI</th>
                <th>Value</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {LR_PERF.kpis.map((k) => (
                <tr key={k.id}>
                  <td>{k.label}</td>
                  <td>
                    <strong>{k.value}</strong>
                  </td>
                  <td>{k.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Trigger performance vs holdout</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Trigger</th>
                <th>Sent</th>
                <th>Holdout</th>
                <th>Book rate sent</th>
                <th>Book rate holdout</th>
              </tr>
            </thead>
            <tbody>
              {LR_PERF.holdout.map((h) => (
                <tr key={h.trigger}>
                  <td>{h.trigger}</td>
                  <td>{h.sent.toLocaleString("en-IN")}</td>
                  <td>{h.holdout}</td>
                  <td>{h.bookRateSent}</td>
                  <td>{h.bookRateHoldout}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
