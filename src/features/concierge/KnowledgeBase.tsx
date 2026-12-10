import { KB } from "../../data/concierge-desk";
import { CG_RULES, DESK_NOW, fmtDate } from "../../data/concierge-engine";

function daysSince(date: string): number {
  return Math.round((Date.parse(`${DESK_NOW.slice(0, 10)}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86400000);
}

/** What the AI may say. Nothing outside this, the booking, the PMS, menus or outlet systems (BR-CG-058). */
export function KnowledgeBase() {
  const stale = KB.filter((e) => daysSince(e.lastReviewed) > CG_RULES.kbReviewDays).length;
  return (
    <div className="stack">
      <section className="bk-strip" aria-label="Knowledge summary">
        <div>
          <strong>{KB.length}</strong>
          <span>entries, each with an owner</span>
        </div>
        <div>
          <strong>{KB.filter((e) => e.notice).length}</strong>
          <span>temporary notice overriding an answer</span>
        </div>
        <div>
          <strong>{stale}</strong>
          <span>past the {CG_RULES.kbReviewDays}-day review date</span>
        </div>
        <div>
          <strong>Weekly</strong>
          <span>unmatched-message review (CJ-06)</span>
        </div>
      </section>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Topic</th>
              <th>Answer the guest gets</th>
              <th>Owner</th>
              <th>Last reviewed</th>
              <th>State</th>
            </tr>
          </thead>
          <tbody>
            {KB.map((e) => {
              const age = daysSince(e.lastReviewed);
              const active = e.notice && Date.parse(e.notice.until) > Date.parse(DESK_NOW);
              return (
                <tr key={e.topic}>
                  <td>
                    {e.topic}
                    <small className="bk-crit neutral">{e.intent}</small>
                  </td>
                  <td>
                    {active ? (
                      <>
                        <strong>{e.notice!.text}</strong>
                        <small className="bk-crit neutral" style={{ display: "block" }}>
                          Replaces: {e.answer}
                        </small>
                      </>
                    ) : (
                      e.answer
                    )}
                  </td>
                  <td>{e.owner}</td>
                  <td>
                    {fmtDate(e.lastReviewed)} · {age} days
                  </td>
                  <td>
                    {active ? <span className="status-pill warn">Temporary notice</span> : age > CG_RULES.kbReviewDays ? <span className="status-pill critical">Review overdue</span> : <span className="status-pill ok">Current</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="bk-foot">A temporary notice overrides the normal answer until it expires (BR-CG-062). An entry past its review date still answers, but time-sensitive topics add “please check with the desk” and the owner is told (BR-CG-061).</p>
    </div>
  );
}
