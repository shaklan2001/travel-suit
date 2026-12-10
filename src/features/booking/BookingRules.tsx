import { RULE_SECTIONS } from "../../data/booking-desk";

/** The configurable rules the engine runs on. The most specific scope wins: tenant → brand → country → property or package → rate plan or supplier. */
export function BookingRules() {
  return (
    <div className="stack">
      <p className="lede bk-lede">
        Every channel reads these rules from one engine, so the AI voice agent, WhatsApp and the staff console always give the same price and policy. <b>Fixed</b> rules can't be switched off; <b>Always on</b> rules have tunable values; <b>Toggle</b> rules can be switched off per scope.
      </p>
      {RULE_SECTIONS.map((section) => (
        <section key={section.title} className="section">
          <h2>{section.title}</h2>
          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Rule</th>
                  <th>Parameter</th>
                  <th>Value</th>
                  <th>Scope</th>
                  <th>Mode</th>
                </tr>
              </thead>
              <tbody>
                {section.rows.map((row) => (
                  <tr key={row.id + row.parameter}>
                    <td className="case-cell">{row.id}</td>
                    <td>{row.rule}</td>
                    <td>
                      <code>{row.parameter}</code>
                    </td>
                    <td>{row.value}</td>
                    <td>{row.scope}</td>
                    <td>
                      <span className={row.mode === "Fixed" ? "status-pill" : row.mode === "Toggle" ? "status-pill warn" : "status-pill ok"}>{row.mode}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
