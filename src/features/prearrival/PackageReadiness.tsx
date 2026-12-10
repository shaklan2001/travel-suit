import { ARRIVALS } from "../../data/prearrival-desk";
import { addMonths, DESK_NOW, docsIssues, fmtDate, PA_RULES, READINESS_LABELS, readinessOf, touchpointPlan } from "../../data/prearrival-engine";
import { fromMs, toMs } from "../../data/booking-engine";
import { readinessPill } from "./pills";

/** Package readiness: traveller documents against the supplier deadline, passport validity, ticket names and transfers. */
export function PackageReadiness() {
  const packages = ARRIVALS.filter((a) => a.kind === "package");
  return (
    <div className="stack">
      {packages.map((p) => {
        const issues = docsIssues(p);
        const need = addMonths(p.returnDate ?? p.depart, PA_RULES.passportValidityMonths);
        const hoursLeft = Math.round((toMs(`${p.supplierDeadline}T23:59`) - toMs(DESK_NOW)) / 3600000);
        const pickup = p.flightArrival ? fromMs(toMs(p.flightArrival) + PA_RULES.transferBufferMin * 60000) : null;
        const next = touchpointPlan(p, DESK_NOW).find((t) => t.status === "scheduled");
        const r = readinessOf(p);
        return (
          <article key={p.ref} className="case-file">
            <header className="case-file-head">
              <div>
                <p className="kicker accent">
                  {p.ref} · {p.leadGuest} · {p.party}
                </p>
                <h2>{p.title}</h2>
              </div>
              <span className={readinessPill(r)}>{READINESS_LABELS[r]}</span>
            </header>
            <p className={`bk-banner${hoursLeft <= 48 ? " warn" : ""}`}>
              Supplier ticketing deadline {fmtDate(p.supplierDeadline!)}: {hoursLeft <= 24 ? "less than a day left" : `${Math.floor(hoursLeft / 24)} days left`}. Without the documents tickets cannot be issued and the supplier's rules apply.
            </p>
            <div className="card table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Traveller</th>
                    <th>Documents</th>
                    <th>Passport valid until</th>
                    <th>Name check</th>
                  </tr>
                </thead>
                <tbody>
                  {(p.travellers ?? []).map((t) => {
                    const expired = t.passportExpiry ? toMs(t.passportExpiry) < toMs(need) : false;
                    const mismatch = t.nameOnPassport ? t.nameOnPassport.toLowerCase() !== t.nameOnTicket.toLowerCase() : false;
                    return (
                      <tr key={t.name}>
                        <td>{t.name}</td>
                        <td>
                          <span className={t.submitted ? "status-pill ok" : "status-pill warn"}>{t.submitted ? "Submitted" : "Missing"}</span>
                        </td>
                        <td>
                          {t.passportExpiry ? fmtDate(t.passportExpiry) : "—"}
                          {expired ? <span className="status-pill critical" style={{ marginLeft: "0.4rem" }}>Under {PA_RULES.passportValidityMonths} months after return</span> : null}
                        </td>
                        <td>{!t.submitted ? "—" : mismatch ? <span className="status-pill critical">Ticket “{t.nameOnTicket}” vs passport “{t.nameOnPassport}”</span> : <span className="status-pill ok">Matches</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {issues.length > 0 ? (
              <div className="case-block gate active">
                <h3>Human gate · Package operations</h3>
                <p>
                  {issues.length} issue{issues.length === 1 ? "" : "s"} found: {issues.map((i) => `${i.traveller}, ${i.issue}`).join("; ")}. The guest gets the pa_document_issue message and a call. Name corrections follow the airline's rules and go to operations. The AI never gives visa or entry advice.
                </p>
              </div>
            ) : null}
            <dl className="brief-rows">
              <div className="filled">
                <dt>Flight arrival</dt>
                <dd>{p.flightArrival ? fmtDate(p.flightArrival, true) : "—"}</dd>
              </div>
              <div className="filled">
                <dt>Transfer pickup</dt>
                <dd>{pickup ? `${fmtDate(pickup, true)} (landing + ${PA_RULES.transferBufferMin} min)` : "—"}</dd>
              </div>
              <div className="filled">
                <dt>Balance</dt>
                <dd>{p.balancePaid ? "Paid" : `${p.currency} ${p.balanceDue.toLocaleString("en-GB")} due ${p.balanceDueDate}`}</dd>
              </div>
              <div className="filled">
                <dt>Next touchpoint</dt>
                <dd>{next ? `${next.id} · ${fmtDate(next.at, true)}` : "—"}</dd>
              </div>
            </dl>
          </article>
        );
      })}
    </div>
  );
}
