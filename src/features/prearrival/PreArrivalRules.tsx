import { PA_RULE_SECTIONS } from "../../data/prearrival-desk";

/** Rules the pre-arrival engine runs on. The most specific scope wins: tenant, brand, country, property or package, rate plan. */
export function PreArrivalRules() {
  return (
    <div className="stack">
      <p className="lede bk-lede">
        Document rules differ by country, so they are configuration: which documents, which fields, which age, and whether an authority report is due. <b>Fixed</b> rules cannot be switched off; <b>Always on</b> rules have tunable values; <b>Toggle</b> rules can be switched off per scope.
      </p>
      {PA_RULE_SECTIONS.map((section) => (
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
                  <tr key={row.id}>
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
