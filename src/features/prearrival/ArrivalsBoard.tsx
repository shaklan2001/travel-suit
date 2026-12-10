"use client";

import { useState } from "react";
import { ARRIVALS, contextFor } from "../../data/prearrival-desk";
import {
  adultsOf,
  DESK_NOW,
  fmtDate,
  guestResultMessage,
  PA_RULES,
  READINESS_LABELS,
  readinessOf,
  tasksOf,
  touchpointPlan,
  verifyGuest,
  VERIF_LABELS,
  type Arrival,
} from "../../data/prearrival-engine";
import { readinessPill, verifPill } from "./pills";

type Filter = "action" | "ready" | "packages" | "all";
type Tool = "checkin" | "messages" | "desk";

const FILTERS: { id: Filter; label: string; test: (a: Arrival) => boolean }[] = [
  { id: "action", label: "Needs action", test: (a) => a.kind === "stay" && readinessOf(a) !== "ready" },
  { id: "ready", label: "Ready", test: (a) => a.kind === "stay" && readinessOf(a) === "ready" },
  { id: "packages", label: "Packages", test: (a) => a.kind === "package" },
  { id: "all", label: "All", test: () => true },
];

function daysTo(date: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${DESK_NOW.slice(0, 10)}T00:00:00Z`)) / 86400000);
}

function whenLabel(a: Arrival): string {
  const d = daysTo(a.arrive);
  const base = a.kind === "package" ? "Departs" : "Arrives";
  return `${base} ${d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`} · ${fmtDate(a.arrive)}`;
}

/** The front desk's arrivals board: every guest's readiness, with the ID checks and touchpoints behind it. */
export function ArrivalsBoard() {
  const [filter, setFilter] = useState<Filter>("action");
  const [selected, setSelected] = useState(ARRIVALS[0].ref);
  const test = FILTERS.find((f) => f.id === filter)!.test;
  const listed = ARRIVALS.filter(test).sort((a, b) => a.arrive.localeCompare(b.arrive));
  const arrival = ARRIVALS.find((a) => a.ref === selected) ?? ARRIVALS[0];

  return (
    <div className="bk-desk">
      <section className="bk-list" aria-label="Arrivals">
        <div className="segmented" role="tablist" aria-label="Arrivals filter">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => {
                setFilter(f.id);
                const first = ARRIVALS.filter(f.test).sort((a, b) => a.arrive.localeCompare(b.arrive))[0];
                if (first) {
                  setSelected(first.ref);
                }
              }}
            >
              {f.label} <b>{ARRIVALS.filter(f.test).length}</b>
            </button>
          ))}
        </div>
        <ul className="bk-rows">
          {listed.map((a) => {
            const r = readinessOf(a);
            const open = tasksOf(a).filter((t) => t.status === "open" && !t.optional);
            return (
              <li key={a.ref}>
                <button type="button" className={a.ref === arrival.ref ? "bk-row active" : "bk-row"} aria-pressed={a.ref === arrival.ref} onClick={() => setSelected(a.ref)}>
                  <span className="bk-row-top">
                    <strong>{a.ref}</strong>
                    <span className={readinessPill(r)}>{READINESS_LABELS[r]}</span>
                  </span>
                  <span className="bk-row-title">{a.title}</span>
                  <span className="bk-row-meta">
                    {a.leadGuest} · {a.party}
                  </span>
                  <span className="bk-row-meta">
                    {whenLabel(a)}
                    {open.length > 0 ? ` · open: ${open.map((t) => t.label).join(", ")}` : ""}
                  </span>
                </button>
              </li>
            );
          })}
          {listed.length === 0 ? <li className="bk-empty">Nothing here.</li> : null}
        </ul>
      </section>
      <ArrivalFile key={arrival.ref} arrival={arrival} />
    </div>
  );
}

function ArrivalFile({ arrival }: { arrival: Arrival }) {
  const [tool, setTool] = useState<Tool>(arrival.kind === "stay" ? "checkin" : "messages");
  const r = readinessOf(arrival);
  const tasks = tasksOf(arrival);
  const tools: Tool[] = arrival.kind === "stay" ? ["checkin", "messages", "desk"] : ["messages", "desk"];
  const facts: [string, string][] = [
    ["Lead guest", arrival.leadGuest],
    ["Phone", arrival.phone],
    ["Party", arrival.party],
    ["Language", arrival.language],
    [arrival.kind === "stay" ? "Stay" : "Trip", arrival.kind === "stay" ? `${fmtDate(arrival.arrive)} → ${fmtDate(arrival.depart)}` : `${fmtDate(arrival.arrive)} → ${fmtDate(arrival.returnDate ?? arrival.depart)}`],
    ["Confirmed", fmtDate(arrival.bookedAt, true)],
  ];

  return (
    <aside className="case-file bk-file" aria-label={`Arrival ${arrival.ref}`}>
      <header className="case-file-head">
        <div>
          <p className="kicker accent">{arrival.title}</p>
          <h2>{arrival.ref}</h2>
        </div>
        <span className={readinessPill(r)}>{READINESS_LABELS[r]}</span>
      </header>
      {arrival.note ? <p className={`bk-banner${r === "action" ? " warn" : ""}`}>{arrival.note}</p> : null}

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
        <h3>Readiness checklist</h3>
        <ul className="agent-status">
          {tasks.map((t) => (
            <li key={t.id} className={t.status === "done" ? "done" : t.status === "na" ? "skipped" : "pending"}>
              <i aria-hidden="true" />
              <span>
                <strong>
                  {t.label}
                  {t.optional ? " (optional)" : ""}
                </strong>
                <small>{t.detail}</small>
              </span>
              <em>{t.status === "done" ? "Done" : t.status === "na" ? "Not needed" : "Open"}</em>
            </li>
          ))}
        </ul>
      </section>

      <div className="segmented" role="tablist" aria-label="Arrival tools">
        {tools.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tool === t} onClick={() => setTool(t)}>
            {t === "checkin" ? "Online check-in" : t === "messages" ? "Messages and calls" : "Desk and PMS"}
          </button>
        ))}
      </div>

      {tool === "checkin" ? <CheckinTool arrival={arrival} /> : null}
      {tool === "messages" ? <MessagesTool arrival={arrival} /> : null}
      {tool === "desk" ? <DeskTool arrival={arrival} /> : null}
    </aside>
  );
}

function CheckinTool({ arrival }: { arrival: Arrival }) {
  const adults = adultsOf(arrival);
  const [open, setOpen] = useState<string | null>(adults.find((g) => g.doc)?.name ?? null);
  return (
    <section className="case-block bk-tool">
      <ul className="bk-payments">
        {arrival.guests.map((g) => {
          const result = verifyGuest(g, contextFor(arrival, g));
          const isAdult = g.age >= PA_RULES.minVerifyAge;
          return (
            <li key={g.name} className={g.verification === "failed" ? "overdue" : "paid"} style={{ display: "block" }}>
              <div className="bk-row-top">
                <span>
                  <strong>{g.name}</strong>
                  <small>
                    {g.age} · {g.nationality}
                    {g.doc ? ` · ${g.doc.type} ${g.doc.numberMasked}` : ""}
                    {!isAdult ? " · not verified (under 18)" : ""}
                  </small>
                </span>
                <span className={isAdult ? verifPill(g.verification) : "status-pill"}>{isAdult ? VERIF_LABELS[g.verification] : "Not required"}</span>
              </div>
              {result ? (
                <>
                  <button type="button" className="ghost-button" onClick={() => setOpen(open === g.name ? null : g.name)} aria-expanded={open === g.name}>
                    {open === g.name ? "Hide checks" : "Show the 9 checks"}
                  </button>
                  {open === g.name ? (
                    <ul className="agent-status" style={{ marginTop: "0.5rem" }}>
                      {result.checks.map((c) => (
                        <li key={c.id} className={c.outcome === "pass" ? "done" : c.outcome === "skipped" ? "skipped" : "pending"}>
                          <i aria-hidden="true" />
                          <span>
                            <strong>{c.name}</strong>
                            <small>{c.detail}</small>
                          </span>
                          <em>{c.outcome === "pass" ? "Pass" : c.outcome === "review" ? "Review" : c.outcome === "fail" ? "Fail" : "Skipped"}</em>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {open === g.name ? <p className="bk-foot">Guest was told: “{guestResultMessage(g.verification)}”</p> : null}
                </>
              ) : isAdult ? (
                <p className="bk-foot">Nothing submitted yet. The one-time link goes to the lead guest on WhatsApp; ID is only ever captured on the secure form, never in chat or on a call.</p>
              ) : null}
              {g.note ? <p className="bk-foot">{g.note}</p> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function MessagesTool({ arrival }: { arrival: Arrival }) {
  const plan = touchpointPlan(arrival, DESK_NOW);
  return (
    <section className="case-block bk-tool">
      <ol className="bk-timeline">
        {plan.map((e, i) => (
          <li key={`${e.id}-${i}`} className={e.status === "skipped" ? "skipped" : e.status}>
            <i aria-hidden="true" />
            <span>
              <strong>
                {e.id} · {e.name}
              </strong>
              <small>
                {fmtDate(e.at, true)} · {e.channel}
                {e.note ? ` · ${e.note}` : ""}
              </small>
            </span>
            <em>{e.status === "sent" ? "Sent" : e.status === "scheduled" ? "Scheduled" : "Skipped"}</em>
          </li>
        ))}
      </ol>
      <p className="bk-foot">A step is skipped when its tasks are already done. One AI call per booking per day, only while tasks stay open (BR-PA-014). ID documents never travel over WhatsApp, SMS or email (BR-PA-069).</p>
    </section>
  );
}

function DeskTool({ arrival }: { arrival: Arrival }) {
  const r = readinessOf(arrival);
  const tasks = tasksOf(arrival);
  const late = arrival.window && /after 10/i.test(arrival.window);
  const lead = arrival.guests[0];
  const minor = lead && lead.age < PA_RULES.minCheckinAge;
  const failed = arrival.guests.filter((g) => g.verification === "failed" || g.verification === "expired");
  const alerts: string[] = [];
  if (late) {
    alerts.push("Late arrival: night desk informed, no-show call suppressed (BR-PA-016).");
  }
  if (minor) {
    alerts.push(`Lead guest is ${lead.age}, under the minimum check-in age of ${PA_RULES.minCheckinAge}: manager decision before arrival (BR-PA-034).`);
  }
  for (const g of failed) {
    alerts.push(`${g.name}: verify at the desk. Online verification could not be completed (BR-PA-054).`);
  }
  if (arrival.guests.some((g) => g.foreign)) {
    alerts.push("Foreign guest: arrival report due within 24 hours of check-in (BR-PA-067).");
  }
  const payload = {
    booking_ref: arrival.ref,
    readiness: r.toUpperCase(),
    arrival_window: arrival.window ?? null,
    requests: arrival.prefs ? [arrival.prefs] : [],
    guests: arrival.guests
      .filter((g) => g.age >= PA_RULES.minVerifyAge)
      .map((g) => ({ name: g.name, nationality: g.nationality, document: g.doc ? { type: g.doc.type.toUpperCase().replace(" ", "_"), number_masked: g.doc.numberMasked } : null, verification: { status: g.verification } })),
    tasks: tasks.map((t) => ({ task: t.id, status: t.status.toUpperCase(), ...(t.optional ? { optional: true } : {}) })),
  };
  return (
    <section className="case-block bk-tool">
      <h3>What the front desk sees on arrival</h3>
      {alerts.length > 0 ? (
        <ul className="bk-components">
          {alerts.map((a) => (
            <li key={a}>
              <span>{a}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="bk-empty">Nothing to flag. Express check-in: look at the physical ID, compare with the verified record (photo, name, last 4 digits), hand over the key.</p>
      )}
      <h3>Sent to the PMS (PA-C7)</h3>
      <pre className="ride-note bk-json">{JSON.stringify(payload, null, 2)}</pre>
      <p className="bk-foot">Document images stay in the verification store; the PMS only receives the fields its country rules need.</p>
    </section>
  );
}
