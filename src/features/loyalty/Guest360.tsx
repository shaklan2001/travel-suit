"use client";

import { useState } from "react";
import { LR_GUESTS, WHAT_IF_PRESETS, type DeskGuest } from "../../data/loyalty-desk";
import {
  DESK_NOW,
  earnPayload,
  evaluateTriggers,
  expectedReturn,
  fillTemplate,
  fmtDate,
  lifecycleOf,
  money,
  rfm,
  travellerType,
  valueBand,
  type ContactEntry,
  type GuestProfile,
} from "../../data/loyalty-engine";
import { addDays } from "../../data/booking-engine";

type WhatIf = (typeof WHAT_IF_PRESETS)[number]["id"];

function applyWhatIf(g: DeskGuest, on: WhatIf[]): { profile: GuestProfile; lots: DeskGuest["lots"]; ledger: ContactEntry[]; opts: { loyaltyEnabled?: boolean; extraMarketingMsgs?: number } } {
  let profile: GuestProfile = { ...g, consents: { ...g.consents }, contacts: [...g.contacts] };
  const opts: { loyaltyEnabled?: boolean; extraMarketingMsgs?: number } = {};
  let ledger = [...g.contacts];
  if (on.includes("complaint")) {
    profile = { ...profile, openComplaint: true, recoveryNeeded: true };
  }
  if (on.includes("stop")) {
    profile = { ...profile, consents: { ...profile.consents, stopMarketing: true, whatsappMarketing: false } };
  }
  if (on.includes("upsell2")) {
    opts.extraMarketingMsgs = 2;
    ledger = [
      ...ledger,
      { at: addDays(DESK_NOW, -5), channel: "whatsapp", type: "marketing", module: "Upsell" },
      { at: addDays(DESK_NOW, -3), channel: "whatsapp", type: "marketing", module: "Upsell" },
    ];
  }
  if (on.includes("call40")) {
    ledger = [...ledger, { at: addDays(DESK_NOW, -40), channel: "call", type: "marketing", module: "Loyalty", trigger: "ET-09" }];
  }
  if (on.includes("inStay")) {
    profile = { ...profile, inCurrentStay: true };
  }
  if (on.includes("loyaltyOff")) {
    opts.loyaltyEnabled = false;
  }
  return { profile, lots: g.lots, ledger, opts };
}

/** W-LR-01 Guest 360 workspace. */
export function Guest360() {
  const [id, setId] = useState(LR_GUESTS[0].id);
  const [whatIf, setWhatIf] = useState<WhatIf[]>([]);
  const original = LR_GUESTS.find((g) => g.id === id)!;
  const { profile, lots, ledger, opts } = applyWhatIf(original, whatIf);
  const at = DESK_NOW;
  const life = lifecycleOf(profile, at);
  const ret = expectedReturn(profile);
  const scores = rfm(profile);
  const band = valueBand(scores.r, scores.f, scores.m);
  const traveller = travellerType(profile);
  const result = evaluateTriggers(profile, at, ledger, { ...opts, lots });
  const balance = lots.reduce((s, l) => s + l.points, 0);
  const msgs30 = ledger.filter((c) => c.type === "marketing" && c.channel !== "call").length + (opts.extraMarketingMsgs ?? 0);
  const calls90 = ledger.filter((c) => c.type === "marketing" && c.channel === "call").length;
  const service7 = ledger.filter((c) => c.type === "service").length;

  return (
    <div className="bk-desk">
      <section className="bk-list" aria-label="Guests">
        <ul className="bk-rows">
          {LR_GUESTS.map((g) => (
            <li key={g.id}>
              <button type="button" className={g.id === id ? "bk-row active" : "bk-row"} aria-pressed={g.id === id} onClick={() => setId(g.id)}>
                <span className="bk-row-top">
                  <strong>{g.member?.number ?? g.id}</strong>
                  <span className={g.recoveryNeeded ? "status-pill critical" : g.member ? "status-pill ok" : "status-pill warn"}>
                    {g.recoveryNeeded ? "Recovery" : g.member?.tier ?? "Prospect"}
                  </span>
                </span>
                <span className="bk-row-title">{g.name}</span>
                <span className="bk-row-meta">
                  {g.bookingRef ?? "No booking"} · {g.lots.reduce((s, l) => s + l.points, 0).toLocaleString("en-IN")} pts
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <aside className="case-file bk-file" aria-label={`Guest 360 for ${original.name}`}>
        <header className="case-file-head">
          <div>
            <p className="kicker accent">
              {original.member?.number ?? original.id}
              {original.bookingRef ? ` · ${original.bookingRef}` : ""}
            </p>
            <h2>{original.name}</h2>
          </div>
          {original.member ? <span className="status-pill ok">{original.member.tier}</span> : <span className="status-pill warn">Not enrolled</span>}
        </header>
        {original.note ? <p className="bk-foot" style={{ margin: 0 }}>{original.note}</p> : null}

        <section className="case-block">
          <h3>Profile and segments</h3>
          <dl className="brief-rows">
            <div className="filled">
              <dt>Lifecycle</dt>
              <dd>
                {life.stage}
                {life.recovery ? " · Recovery needed" : ""}
                <small className="bk-crit neutral">{life.why} ({life.rule})</small>
              </dd>
            </div>
            <div className="filled">
              <dt>Expected return</dt>
              <dd>
                {ret.opens ? fmtDate(ret.opens) : "—"}
                <small className="bk-crit neutral">
                  {ret.opens ? ret.why.replace(ret.opens, fmtDate(ret.opens)) : ret.why}
                </small>
              </dd>
            </div>
            <div className="filled">
              <dt>RFM / value</dt>
              <dd>
                R{scores.r} F{scores.f} M{scores.m} · {band.band}
                <small className="bk-crit neutral">{band.why}</small>
              </dd>
            </div>
            <div className="filled">
              <dt>Traveller</dt>
              <dd>{traveller.type}</dd>
            </div>
            <div className="filled">
              <dt>Balance</dt>
              <dd>{balance.toLocaleString("en-IN")} points ({money(balance, "INR")})</dd>
            </div>
          </dl>
        </section>

        {original.member ? (
          <section className="case-block">
            <h3>Tier progress</h3>
            <p className="bk-lede">
              {original.member.nightsThisYear} nights · {original.member.staysThisYear} stays this year · joined {fmtDate(original.member.joinedAt)}
            </p>
          </section>
        ) : null}

        {original.member && original.pointsPostedToday ? (
          <section className="case-block">
            <h3>LR-C3 earn posting</h3>
            <pre className="bk-foot" style={{ whiteSpace: "pre-wrap" }}>
              {JSON.stringify(
                earnPayload(
                  original.member.number,
                  `${original.bookingRef ?? original.id}-STAY-1`,
                  [
                    { category: "ROOM", amount: 33500 },
                    { category: "EXTRAS", amount: 6000 },
                  ],
                  original.member.tier,
                  "INR",
                  "2028-12-24",
                ),
                null,
                2,
              )}
            </pre>
          </section>
        ) : null}

        <section className="case-block">
          <h3>Points lots</h3>
          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Points</th>
                  <th>Earned</th>
                  <th>Expires</th>
                  <th>Source</th>
                </tr>
              </thead>
              <tbody>
                {lots.length ? (
                  lots.map((lot, i) => (
                    <tr key={`${lot.earnedAt}-${i}`}>
                      <td>{lot.points.toLocaleString("en-IN")}</td>
                      <td>{fmtDate(lot.earnedAt)}</td>
                      <td>{lot.expiresAt ? fmtDate(lot.expiresAt) : "—"}</td>
                      <td>{lot.sourceRef ?? "—"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4}>No lots</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="case-block">
          <h3>What if</h3>
          <div className="bk-options" role="group" aria-label="What if">
            {WHAT_IF_PRESETS.map((w) => {
              const on = whatIf.includes(w.id);
              return (
                <button key={w.id} type="button" className={on ? "chip active" : "chip"} aria-pressed={on} onClick={() => setWhatIf(on ? whatIf.filter((x) => x !== w.id) : [...whatIf, w.id])}>
                  {w.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="case-block">
          <h3>Triggers at {fmtDate(at, true)}</h3>
          {result.sent.length ? (
            <ul className="agent-status">
              {result.sent.map((s, i) => (
                <li key={`${s.trigger}-${i}`} className="done">
                  <i />
                  <span>
                    <strong>{s.trigger} sent</strong>
                    <small>
                      {s.channel}
                      {s.call ? " + call" : ""} · {s.type}
                    </small>
                  </span>
                  <em>Live</em>
                </li>
              ))}
            </ul>
          ) : (
            <p className="bk-foot">No trigger sent right now.</p>
          )}
          {result.suppressed.length ? (
            <div className="card table-wrap" style={{ marginTop: "0.75rem" }}>
              <table>
                <thead>
                  <tr>
                    <th>Trigger</th>
                    <th>Code</th>
                    <th>Reason</th>
                    <th>Rule</th>
                  </tr>
                </thead>
                <tbody>
                  {result.suppressed.map((s, i) => (
                    <tr key={`${s.trigger}-${s.code}-${i}`}>
                      <td>{s.trigger}</td>
                      <td>{s.code}</td>
                      <td>{s.reason}</td>
                      <td>{s.rule}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>

        <section className="case-block">
          <h3>Contact ledger</h3>
          <p className="bk-foot">
            Marketing messages / 30 d: {msgs30} of 4 · Marketing calls / 90 d: {calls90} of 1 · Service / 7 d: {service7} of 3
          </p>
          <ul className="bk-timeline">
            {ledger.length ? (
              ledger.map((c, i) => (
                <li key={`${c.at}-${i}`}>
                  <strong>{fmtDate(c.at, true)}</strong> · {c.module} · {c.type} · {c.channel}
                  {c.trigger ? ` · ${c.trigger}` : ""}
                </li>
              ))
            ) : (
              <li>No contacts in the ledger yet.</li>
            )}
          </ul>
        </section>

        {original.messagePreview ? (
          <section className="case-block">
            <h3>Next message</h3>
            <p className="bk-lede">{fillTemplate(original.messagePreview.template, original.messagePreview.values)}</p>
          </section>
        ) : null}

        {original.gate ? (
          <section className="case-block gate active">
            <h3>{original.gate.title}</h3>
            <p>{original.gate.detail}</p>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
