"use client";

import { useState } from "react";
import { CASE_STATE_LABELS, CASES, DUBAI_PACKAGE, EVENTS, type DisruptionCase } from "../../data/disruption-desk";
import {
  careCheck,
  caseSeverity,
  compareCases,
  contactDeadline,
  costCheck,
  DESK_NOW,
  DR_RULES,
  fmtDate,
  money,
  refundFor,
  replyDeadline,
  scenarioById,
  SEVERITY_INFO,
  type Severity,
} from "../../data/disruption-engine";
import { toMs } from "../../data/booking-engine";

type Filter = "action" | "done" | "all";

const DONE = ["auto_resolved", "resolved", "closed", "no_action"];

function severityOf(c: DisruptionCase): { severity: Severity; why: string } {
  const hours = (toMs(c.startsAt) - toMs(c.detectedAt)) / 3600000;
  return caseSeverity(scenarioById(c.scenario).severity, hours, { delayMin: c.scenario === "DS-03" ? c.delayMin : undefined, stranded: c.stranded });
}

const FILTERS: { id: Filter; label: string; test: (c: DisruptionCase) => boolean }[] = [
  { id: "action", label: "Open", test: (c) => !DONE.includes(c.state) },
  { id: "done", label: "Resolved", test: (c) => DONE.includes(c.state) },
  { id: "all", label: "All", test: () => true },
];

function sorted(list: DisruptionCase[]) {
  return [...list].sort((a, b) => compareCases({ ...a, severity: severityOf(a).severity }, { ...b, severity: severityOf(b).severity }));
}

function sevPill(s: Severity) {
  return s === "S1" ? "status-pill critical" : s === "S2" ? "status-pill warn" : "status-pill";
}

/** Case workspace: one case per affected booking, worked in priority order. */
export function CaseWorkspace() {
  const [filter, setFilter] = useState<Filter>("action");
  const [selected, setSelected] = useState(sorted(CASES.filter(FILTERS[0].test))[0].id);
  const listed = sorted(CASES.filter(FILTERS.find((f) => f.id === filter)!.test));
  const c = CASES.find((x) => x.id === selected) ?? CASES[0];

  return (
    <div className="bk-desk">
      <section className="bk-list" aria-label="Disruption cases">
        <div className="segmented" role="tablist" aria-label="Case filter">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => {
                setFilter(f.id);
                const first = sorted(CASES.filter(f.test))[0];
                if (first) {
                  setSelected(first.id);
                }
              }}
            >
              {f.label} <b>{CASES.filter(f.test).length}</b>
            </button>
          ))}
        </div>
        <ul className="bk-rows">
          {listed.map((x) => {
            const sev = severityOf(x).severity;
            return (
              <li key={x.id}>
                <button type="button" className={x.id === c.id ? "bk-row active" : "bk-row"} aria-pressed={x.id === c.id} onClick={() => setSelected(x.id)}>
                  <span className="bk-row-top">
                    <strong>
                      {x.id} · {sev}
                    </strong>
                    <span className={DONE.includes(x.state) ? "status-pill ok" : sevPill(sev)}>{CASE_STATE_LABELS[x.state]}</span>
                  </span>
                  <span className="bk-row-title">
                    {scenarioById(x.scenario).name} · {x.booking}
                  </span>
                  <span className="bk-row-meta">
                    {x.guest} · {x.party}
                  </span>
                  <span className="bk-row-meta">
                    {x.inDestination ? "In destination · " : ""}
                    {x.specialAssistance ? "Special assistance · " : ""}
                    {x.vip ? "VIP · " : ""}
                    Starts {fmtDate(x.startsAt, true)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <CaseFile key={c.id} c={c} />
    </div>
  );
}

function CaseFile({ c }: { c: DisruptionCase }) {
  const { severity, why } = severityOf(c);
  const event = EVENTS.find((e) => e.id === c.eventId)!;
  const scenario = scenarioById(c.scenario);
  const contactBy = contactDeadline(c.detectedAt, severity);
  const contactMet = c.contactedAt ? toMs(c.contactedAt) <= toMs(contactBy) : toMs(DESK_NOW) <= toMs(contactBy);
  const reply = c.contactedAt && c.options.length > 0 ? replyDeadline(c.contactedAt, severity) : null;
  const [choice, setChoice] = useState<string | null>(c.chosen ?? null);
  const done = DONE.includes(c.state);

  return (
    <aside className="case-file bk-file" aria-label={`Case ${c.id}`}>
      <header className="case-file-head">
        <div>
          <p className="kicker accent">
            {scenario.id} · {event.title}
          </p>
          <h2>{c.id}</h2>
        </div>
        <span className={done ? "status-pill ok" : sevPill(severity)}>
          {severity} · {CASE_STATE_LABELS[c.state]}
        </span>
      </header>
      {c.note ? <p className={`bk-banner${c.specialAssistance || c.state === "assessing" ? " warn" : ""}`}>{c.note}</p> : null}

      <section className="case-block">
        <dl className="brief-rows">
          {(
            [
              ["Booking", `${c.booking} · ${c.product}`],
              ["Guest", `${c.guest} · ${c.party}`],
              ["Starts", fmtDate(c.startsAt, true)],
              ["Detected", fmtDate(c.detectedAt, true)],
              ["Severity", `${severity}: ${SEVERITY_INFO[severity].meaning}`],
              ["Contact", `${SEVERITY_INFO[severity].by}`],
            ] as [string, string][]
          ).map(([label, value]) => (
            <div key={label} className="filled">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="bk-foot">{why} (BR-DR-016).</p>
      </section>

      <section className="case-block">
        <h3>First contact · within {SEVERITY_INFO[severity].contact}</h3>
        <ul className="agent-status">
          <li className={contactMet ? "done" : "pending"}>
            <i aria-hidden="true" />
            <span>
              <strong>{c.contactedAt ? `Contacted ${fmtDate(c.contactedAt, true)}` : "Not contacted yet"}</strong>
              <small>Deadline {fmtDate(contactBy, true)}. A miss alerts the disruption manager (SA-04).</small>
            </span>
            <em>{contactMet ? "Met" : "Missed"}</em>
          </li>
        </ul>
      </section>

      <section className="case-block">
        <h3>Impact, along the dependency map</h3>
        <table className="bk-money">
          <thead>
            <tr>
              <th>Component</th>
              <th>Effect</th>
              <th>Proposed adjustment</th>
            </tr>
          </thead>
          <tbody>
            {c.impact.map((i) => (
              <tr key={i.item}>
                <td>{i.item}</td>
                <td>{i.effect}</td>
                <td>{i.adjustment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {c.options.length > 0 ? (
        <section className="case-block">
          <h3>Options{reply ? ` · reply by ${fmtDate(reply, true)}` : ""}</h3>
          <ul className="bk-components">
            {c.options.map((o) => {
              const cost = o.originalSell !== undefined && o.altSell !== undefined ? costCheck(o.originalSell, o.altSell, { walk: o.walk }) : null;
              const refund = o.refund && c.currency === "EUR" ? refundFor(DUBAI_PACKAGE, o.refund) : null;
              return (
                <li key={o.key} style={{ display: "block" }}>
                  <div className="bk-row-top">
                    <span>
                      <strong>
                        {o.key}) {o.label}
                      </strong>
                      <small>{o.detail}</small>
                    </span>
                    {choice === o.key ? <span className="status-pill ok">Chosen</span> : c.defaultOption === o.key ? <span className="status-pill">Default</span> : null}
                  </div>
                  {cost ? (
                    <small className={cost.withinCap ? "bk-crit positive" : "bk-crit negative"}>
                      {money(cost.diff, c.currency)} difference · {cost.text}. Guest pays {money(cost.guestCost, c.currency)}.
                    </small>
                  ) : null}
                  {refund ? (
                    <small className="bk-crit neutral">
                      Refund {money(refund.refund, c.currency)} or voucher {money(refund.voucher, c.currency)} ({refund.rules})
                    </small>
                  ) : null}
                </li>
              );
            })}
          </ul>
          {!done && c.state !== "assessing" ? (
            <div className="bk-options" role="group" aria-label="Record the guest's choice">
              {c.options.map((o) => {
                const cost = o.originalSell !== undefined && o.altSell !== undefined ? costCheck(o.originalSell, o.altSell, { walk: o.walk }) : null;
                const blocked = cost ? !cost.withinCap : false;
                return (
                  <button key={o.key} type="button" className={choice === o.key ? "chip active" : "chip"} disabled={blocked} aria-pressed={choice === o.key} onClick={() => setChoice(o.key)}>
                    Guest chose {o.key}
                  </button>
                );
              })}
            </div>
          ) : null}
          <p className="bk-foot">
            {severity === "S1"
              ? `No reply in ${DR_RULES.replyMin.S1} minutes applies the top-ranked rebooking.`
              : c.defaultOption
                ? `No reply by the deadline applies option ${c.defaultOption}.`
                : ""}{" "}
            New components are booked before old ones are cancelled, so there is never a gap (BR-DR-039). A later choice by call replaces an earlier one only if execution has not started.
          </p>
        </section>
      ) : null}

      {c.care ? (
        <section className="case-block">
          <h3>Duty of care · stranded</h3>
          <table className="bk-money">
            <thead>
              <tr>
                <th>Item</th>
                <th>Check</th>
                <th>Paid</th>
              </tr>
            </thead>
            <tbody>
              {c.care.map((item) => {
                const check = careCheck(item, c.currency);
                return (
                  <tr key={item.text}>
                    <td>
                      {item.text}
                      <small className="bk-crit neutral">{item.mode === "arranged" ? "Arranged by operations" : "Self-arranged, receipt uploaded"}</small>
                    </td>
                    <td>{check.text}</td>
                    <td>{money(check.paid, c.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="bk-foot">The airline may owe care or compensation under its own rules; the traveller is told, but no amount is ever promised (BR-DR-075, 077).</p>
        </section>
      ) : null}

      <section className="case-block">
        <h3>Messages</h3>
        <ol className="bk-timeline">
          {c.messages.map((m, i) => (
            <li key={`${m.id}-${i}`} className={toMs(m.at) <= toMs(DESK_NOW) ? "sent" : "scheduled"}>
              <i aria-hidden="true" />
              <span>
                <strong>
                  {m.id} · {m.channel}
                </strong>
                <small>
                  {fmtDate(m.at, true)} · {m.text}
                </small>
              </span>
              <em>{toMs(m.at) <= toMs(DESK_NOW) ? "Sent" : "Scheduled"}</em>
            </li>
          ))}
        </ol>
        <p className="bk-foot">Disruption messages are booking-critical: sent regardless of marketing consent, and S1 is exempt from quiet hours. Facts only, never speculation about causes.</p>
      </section>

      {c.state === "assessing" || c.state === "in_queue" ? (
        <div className="case-block gate active">
          <h3>Human gate · {c.state === "assessing" ? "Disruption manager" : "Operations agent"}</h3>
          <p>{c.state === "assessing" ? "Approve or reject the option above the cost cap before anything is offered to the guest." : "Owns the guest from here: talks through the options by phone and records the choice with consent."}</p>
        </div>
      ) : null}
    </aside>
  );
}
