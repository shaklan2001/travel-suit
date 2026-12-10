"use client";

import { useState } from "react";
import { PROPERTY, REQUESTS } from "../../data/concierge-desk";
import {
  ackWindow,
  clockOf,
  DESK_NOW,
  escalationOf,
  fmtAt,
  fmtClock,
  fmtDate,
  intentById,
  LEVELS,
  notifyLadder,
  type ServiceRequest,
} from "../../data/concierge-engine";

type Filter = "attention" | "open" | "parked" | "all";

const STATUS_LABELS: Record<ServiceRequest["status"], string> = {
  new: "Not accepted",
  accepted: "Accepted",
  in_progress: "In progress",
  done: "Done",
  scheduled: "Scheduled",
  waiting_payment: "Waiting for payment",
  reopened: "Reopened",
};

function levelRank(l: string): number {
  return Number(l.slice(1));
}

function infoFor(req: ServiceRequest) {
  const clock = clockOf(req, DESK_NOW);
  const esc = escalationOf(req, DESK_NOW);
  return { clock, esc, intent: intentById(req.intent) };
}

const FILTERS: { id: Filter; label: string; test: (r: ServiceRequest) => boolean }[] = [
  { id: "attention", label: "Escalated", test: (r) => r.status !== "done" && levelRank(escalationOf(r, DESK_NOW).level) >= 2 },
  { id: "open", label: "On track", test: (r) => r.status !== "done" && r.status !== "scheduled" && r.status !== "waiting_payment" && levelRank(escalationOf(r, DESK_NOW).level) < 2 },
  { id: "parked", label: "Scheduled or waiting", test: (r) => r.status === "scheduled" || r.status === "waiting_payment" },
  { id: "all", label: "All", test: () => true },
];

function pillFor(req: ServiceRequest): { cls: string; text: string } {
  const { esc } = infoFor(req);
  if (req.status === "done") {
    return { cls: "status-pill ok", text: "Done" };
  }
  if (levelRank(esc.level) >= 3) {
    return { cls: "status-pill critical", text: `${esc.level} · ${STATUS_LABELS[req.status]}` };
  }
  if (levelRank(esc.level) === 2) {
    return { cls: "status-pill warn", text: `${esc.level} · ${STATUS_LABELS[req.status]}` };
  }
  return { cls: "status-pill", text: STATUS_LABELS[req.status] };
}

/** Live operations board: every open request with its SLA clocks and escalation level. */
export function LiveBoard() {
  const [filter, setFilter] = useState<Filter>("attention");
  const [selected, setSelected] = useState(REQUESTS[0].id);
  const test = FILTERS.find((f) => f.id === filter)!.test;
  const listed = REQUESTS.filter(test).sort((a, b) => levelRank(escalationOf(b, DESK_NOW).level) - levelRank(escalationOf(a, DESK_NOW).level));
  const req = REQUESTS.find((r) => r.id === selected) ?? REQUESTS[0];

  return (
    <div className="stack">
      <section className="bk-strip" aria-label="Operations summary">
        <div>
          <strong>{REQUESTS.filter((r) => r.status !== "done").length}</strong>
          <span>open requests at {PROPERTY.split(",")[0]}</span>
        </div>
        <div>
          <strong>{REQUESTS.filter((r) => r.status !== "done" && levelRank(escalationOf(r, DESK_NOW).level) >= 2).length}</strong>
          <span>escalated to a supervisor or above</span>
        </div>
        <div>
          <strong>94%</strong>
          <span>acknowledged within SLA today</span>
        </div>
        <div>
          <strong>78%</strong>
          <span>conversations closed by the AI</span>
        </div>
      </section>
      <div className="bk-desk">
        <section className="bk-list" aria-label="Requests">
          <div className="segmented" role="tablist" aria-label="Request filter">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => {
                  setFilter(f.id);
                  const first = REQUESTS.filter(f.test)[0];
                  if (first) {
                    setSelected(first.id);
                  }
                }}
              >
                {f.label} <b>{REQUESTS.filter(f.test).length}</b>
              </button>
            ))}
          </div>
          <ul className="bk-rows">
            {listed.map((r) => {
              const { clock, intent } = infoFor(r);
              const pill = pillFor(r);
              return (
                <li key={r.id}>
                  <button type="button" className={r.id === req.id ? "bk-row active" : "bk-row"} aria-pressed={r.id === req.id} onClick={() => setSelected(r.id)}>
                    <span className="bk-row-top">
                      <strong>
                        {r.id} · {r.priority}
                        {r.vip ? " · VIP" : ""}
                      </strong>
                      <span className={pill.cls}>{pill.text}</span>
                    </span>
                    <span className="bk-row-title">
                      {intent.name} · {r.room === "Package" ? "Package traveller" : `Room ${r.room}`}
                    </span>
                    <span className="bk-row-meta">
                      {r.guest} · {r.dept}
                      {r.assignee ? ` · ${r.assignee}` : ""}
                    </span>
                    <span className="bk-row-meta">{r.status === "done" ? "Resolved" : r.status === "scheduled" || r.status === "waiting_payment" ? STATUS_LABELS[r.status] : `Resolve: ${fmtClock(clock.resolveMinutes)}`}</span>
                  </button>
                </li>
              );
            })}
            {listed.length === 0 ? <li className="bk-empty">Nothing here.</li> : null}
          </ul>
        </section>
        <RequestFile key={req.id} req={req} />
      </div>
    </div>
  );
}

function RequestFile({ req }: { req: ServiceRequest }) {
  const { clock, esc, intent } = infoFor(req);
  const pill = pillFor(req);
  const holder = LEVELS.find((l) => l.level === esc.level);
  const window = ackWindow(esc.level);
  const facts: [string, string][] = [
    ["Guest", req.guest],
    ["Location", req.room === "Package" ? "On trip" : `Room ${req.room}`],
    ["Channel", req.channel],
    ["Language", req.language],
    ["Created", fmtDate(req.created, true)],
    ["Owner", `${intent.owner} · ${intent.fulfilment}`],
  ];

  return (
    <aside className="case-file bk-file" aria-label={`Request ${req.id}`}>
      <header className="case-file-head">
        <div>
          <p className="kicker accent">
            {intent.id} · {intent.name}
          </p>
          <h2>{req.id}</h2>
        </div>
        <span className={pill.cls}>{pill.text}</span>
      </header>
      <p className={`bk-banner${levelRank(esc.level) >= 3 && req.status !== "done" ? " critical" : levelRank(esc.level) === 2 ? " warn" : ""}`}>{req.details}</p>
      {req.note ? <p className="bk-banner">{req.note}</p> : null}

      <section className="case-block">
        <dl className="brief-rows">
          {facts.map(([label, value]) => (
            <div key={label} className="filled">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="case-block">
        <h3>Service clock · priority {req.priority}</h3>
        <ul className="agent-status">
          <li className={clock.ackState === "met" ? "done" : clock.ackState === "late" ? "pending" : "skipped"}>
            <i aria-hidden="true" />
            <span>
              <strong>Acknowledge</strong>
              <small>{clock.ackDue ? `Due ${fmtAt(clock.ackDue)}${req.acceptedAt ? `, accepted ${fmtAt(req.acceptedAt)} by ${req.assignee}` : ""}` : "Not applicable"}</small>
            </span>
            <em>{clock.ackState === "met" ? "Met" : clock.ackState === "late" ? "Missed" : clock.ackState === "due" ? fmtClock(clock.ackMinutes) : "–"}</em>
          </li>
          <li className={clock.resolveState === "closed" ? "done" : clock.resolveState === "late" ? "pending" : "working"}>
            <i aria-hidden="true" />
            <span>
              <strong>Resolve</strong>
              <small>{clock.resolveDue ? `Due ${fmtAt(clock.resolveDue)}` : "No resolve time"}</small>
            </span>
            <em>{clock.resolveState === "closed" ? "Done" : clock.resolveState === "n/a" ? "–" : fmtClock(clock.resolveMinutes)}</em>
          </li>
        </ul>
        <p className="bk-foot">
          {req.reassignments > 0 ? `${req.reassignments} reassignment${req.reassignments === 1 ? "" : "s"}. ` : ""}
          {req.chased > 0 ? `Guest chased ${req.chased} times. ` : ""}
          Sentiment {req.sentiment.toFixed(2)}.
        </p>
      </section>

      <section className="case-block">
        <h3>Escalation ladder</h3>
        <ol className="bk-timeline">
          {LEVELS.map((l) => {
            const on = l.level === esc.level;
            const passed = levelRank(l.level) < levelRank(esc.level);
            return (
              <li key={l.level} className={on ? "scheduled" : passed ? "sent" : "skipped"}>
                <i aria-hidden="true" />
                <span>
                  <strong>
                    {l.level} · {l.who}
                  </strong>
                  <small>{l.role}</small>
                </span>
                <em>{on ? "Here now" : ""}</em>
              </li>
            );
          })}
        </ol>
        {esc.reasons.length > 0 ? (
          <ul className="bk-components" style={{ marginTop: "0.5rem" }}>
            {esc.reasons.map((r) => (
              <li key={r.rule + r.text}>
                <span>
                  <strong>{r.rule}</strong>
                  <small>{r.text}</small>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {window && req.status !== "done" ? <p className="bk-foot">{holder?.who} must acknowledge within {window} minutes, else it goes up a level (BR-CG-044). Delivered by push, WhatsApp{levelRank(esc.level) >= 3 ? " and an automated call" : ""} (BR-CG-043).</p> : null}
      </section>

      <section className="case-block">
        <h3>How staff were notified</h3>
        <ol className="bk-timeline">
          {notifyLadder(req.priority).map((n, index) => (
            <li key={`${n.at}-${index}`} className="scheduled">
              <i aria-hidden="true" />
              <span>
                <strong>{n.step}</strong>
              </span>
              <em>{n.at}</em>
            </li>
          ))}
        </ol>
      </section>

      <section className="case-block">
        <h3>What happened</h3>
        <ol className="bk-timeline">
          {req.events.map((e, i) => (
            <li key={`${e.at}-${i}`} className="sent">
              <i aria-hidden="true" />
              <span>
                <strong>{e.text}</strong>
                <small>{fmtDate(e.at, true)}</small>
              </span>
              <em />
            </li>
          ))}
        </ol>
        {req.attachments ? <p className="bk-foot">Attached for staff: {req.attachments.join(", ")}</p> : null}
      </section>

      {levelRank(esc.level) >= 2 && req.status !== "done" ? (
        <div className="case-block gate active">
          <h3>Human gate · {holder?.who}</h3>
          <p>Can reassign, change priority, add notes, contact the guest, record a recovery gesture within their authority (L3 up to one night's room rate, L4 unlimited), and close with a reason. The AI never decides refunds or compensation (BR-CG-039).</p>
        </div>
      ) : null}
    </aside>
  );
}
