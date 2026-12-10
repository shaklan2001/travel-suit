import { CG_RULE_SECTIONS, ROSTER } from "../../data/concierge-desk";
import { assign, CG_RULES, DEPTS, DESK_NOW, deptOpen, LEVELS, lateCheckout, type Dept } from "../../data/concierge-engine";

const demos: { title: string; dept: Dept; zone: string; skill: string | null }[] = [
  { title: "AC fault, room 305", dept: "ENG", zone: "Floor 3", skill: "AC" },
  { title: "Blocked toilet, room 112", dept: "ENG", zone: "Floor 1", skill: "Plumbing" },
  { title: "Towels, room 412", dept: "HK", zone: "Floor 4", skill: null },
];

/** Who gets each request, how fast, and who it goes up to. */
export function RoutingEscalation() {
  const lc = [
    { label: "Check out at 11:30, room free", out: lateCheckout({ requested: "11:30", arrivalTonight: false, occupancyAboveThreshold: false, roomFree: true }) },
    { label: "Check out at 14:00, room free", out: lateCheckout({ requested: "14:00", arrivalTonight: false, occupancyAboveThreshold: false, roomFree: true }) },
    { label: "Check out at 14:00, arrival tonight", out: lateCheckout({ requested: "14:00", arrivalTonight: true, occupancyAboveThreshold: false, roomFree: true }) },
    { label: "Check out at 14:00, tier guarantees 15:00", out: lateCheckout({ requested: "14:00", arrivalTonight: true, occupancyAboveThreshold: true, roomFree: false, tierGuaranteedUntil: "15:00" }) },
  ];
  return (
    <div className="stack">
      <section className="section">
        <h2>Escalation ladder</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Level</th>
                <th>Who</th>
                <th>Role</th>
                <th>Must acknowledge within</th>
              </tr>
            </thead>
            <tbody>
              {LEVELS.map((l) => (
                <tr key={l.level}>
                  <td className="case-cell">{l.level}</td>
                  <td>{l.who}</td>
                  <td>{l.role}</td>
                  <td>{l.level === "L2" ? `${CG_RULES.ackMin.L2} min` : l.level === "L3" ? `${CG_RULES.ackMin.L3} min` : l.level === "L4" ? `${CG_RULES.ackMin.L4} min` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="bk-foot">Emergencies skip the ladder: security and the duty manager are alerted at once (BR-CG-041).</p>
      </section>

      <section className="section">
        <h2>Departments and who is on duty</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Department</th>
                <th>Hours</th>
                <th>Now</th>
                <th>On duty</th>
              </tr>
            </thead>
            <tbody>
              {DEPTS.map((d) => {
                const open = deptOpen(d.code, DESK_NOW);
                const staff = ROSTER.filter((s) => s.dept === d.code && s.onDuty);
                return (
                  <tr key={d.code}>
                    <td className="case-cell">{d.code}</td>
                    <td>
                      {d.name}
                      <small className="bk-crit neutral">{d.typical}</small>
                    </td>
                    <td>{d.hours}</td>
                    <td>
                      <span className={open.open ? "status-pill ok" : "status-pill warn"}>{open.open ? "Open" : `Closed, opens ${open.opensAt}`}</span>
                    </td>
                    <td>{staff.length > 0 ? staff.map((s) => `${s.name} (${s.open} open)`).join(", ") : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Who gets this request</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Request</th>
                <th>Assigned to</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              {demos.map((d) => {
                const r = assign(d.dept, d.zone, d.skill, ROSTER);
                return (
                  <tr key={d.title}>
                    <td>{d.title}</td>
                    <td>{r.staff ? `${r.staff.name}, ${r.staff.role}` : "Nobody on duty"}</td>
                    <td>{r.why}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="bk-foot">Zone first, then fewest open requests, then the right skill (BR-CG-011).</p>
      </section>

      <section className="section">
        <h2>Late checkout decisions (6.6)</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Case</th>
                <th>Outcome</th>
              </tr>
            </thead>
            <tbody>
              {lc.map((c) => (
                <tr key={c.label}>
                  <td>{c.label}</td>
                  <td>{c.out.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {CG_RULE_SECTIONS.map((section) => (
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
