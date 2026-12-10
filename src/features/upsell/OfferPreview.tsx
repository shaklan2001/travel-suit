"use client";

import { useState } from "react";
import { CONVERSATION_PRESETS, UP_BOOKINGS } from "../../data/upsell-desk";
import { fmtDate, money, select, STAGE_LABELS, TOUCHPOINTS, UP_RULES, type Selected, type UpBooking } from "../../data/upsell-engine";
import { fromMs, toMs } from "../../data/booking-engine";

type WhatIf = "complaint" | "disruption" | "stop" | "consent" | "severe" | "cap";

const WHAT_IFS: { id: WhatIf; label: string }[] = [
  { id: "complaint", label: "Complaint opened 5 min ago" },
  { id: "disruption", label: "Disruption case opened" },
  { id: "stop", label: "Guest replied STOP" },
  { id: "consent", label: "No marketing consent" },
  { id: "severe", label: "Severe-weather alert" },
  { id: "cap", label: "Message cap reached" },
];

function applyWhatIf(b: UpBooking, at: string, on: WhatIf[]): UpBooking {
  const before = fromMs(toMs(at) - 5 * 60000);
  let next: UpBooking = { ...b };
  if (on.includes("complaint")) next = { ...next, complaint: { opened: before, code: "REQ-4861" } };
  if (on.includes("disruption")) next = { ...next, disruption: { opened: before, code: "DC-2290" } };
  if (on.includes("stop")) next = { ...next, stop: true };
  if (on.includes("consent")) next = { ...next, consent: false };
  if (on.includes("severe")) next = { ...next, weather: [...next.weather, { date: at.slice(0, 10), rainPct: 95, tempC: 27, severe: true }] };
  if (on.includes("cap")) next = { ...next, msgsThisWeek: UP_RULES.maxMsgsWeek, msgsThisStay: UP_RULES.maxMsgsStay };
  return next;
}

function priceLine(s: Selected, currency: string): string {
  if (s.price.total === 0) {
    return "No charge";
  }
  return s.price.perNight && s.price.nights
    ? `${money(s.price.perNight, currency)} a night, ${money(s.price.total, currency)} in total including taxes`
    : `${money(s.price.total, currency)} including taxes`;
}

/** W-UP-03 Preview: pick a booking and a touchpoint, see which offers would go out, which are suppressed, and why. */
export function OfferPreview() {
  const [ref, setRef] = useState(UP_BOOKINGS[0].ref);
  const [tpId, setTpId] = useState("PA-02");
  const [topic, setTopic] = useState(0);
  const [whatIf, setWhatIf] = useState<WhatIf[]>([]);
  const original = UP_BOOKINGS.find((b) => b.ref === ref)!;
  const tp = TOUCHPOINTS.find((t) => t.id === tpId)!;
  const b = applyWhatIf(original, tp.at(original), whatIf);
  const result = select(b, tp, tp.channel === "conversation" ? { topic: CONVERSATION_PRESETS[topic] } : {});

  return (
    <div className="bk-desk">
      <section className="bk-list" aria-label="Bookings">
        <ul className="bk-rows">
          {UP_BOOKINGS.map((x) => (
            <li key={x.ref}>
              <button type="button" className={x.ref === ref ? "bk-row active" : "bk-row"} aria-pressed={x.ref === ref} onClick={() => setRef(x.ref)}>
                <span className="bk-row-top">
                  <strong>{x.ref}</strong>
                  <span className={x.status === "confirmed" && x.sourceAllowsOffers ? "status-pill ok" : "status-pill warn"}>{x.status === "confirmed" ? (x.sourceAllowsOffers ? "Confirmed" : "Channel blocks offers") : "Not confirmed"}</span>
                </span>
                <span className="bk-row-title">{x.title}</span>
                <span className="bk-row-meta">
                  {x.guest} · {x.adults} adult{x.adults > 1 ? "s" : ""}
                  {x.childAges.length ? ` + child (${x.childAges.join(", ")})` : ""}
                  {x.occasion ? ` · ${x.occasion}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <aside className="case-file bk-file" aria-label={`Offer preview for ${b.ref}`}>
        <header className="case-file-head">
          <div>
            <p className="kicker accent">
              {b.ref} · {b.ratePlan}
            </p>
            <h2>{b.guest}</h2>
          </div>
          {b.loyalty ? <span className="status-pill ok">{b.loyalty.tier} tier</span> : null}
        </header>
        {b.note ? <p className="bk-foot" style={{ margin: 0 }}>{b.note}</p> : null}

        <section className="case-block">
          <h3>Touchpoint</h3>
          <div className="bk-options" role="group" aria-label="Touchpoint">
            {TOUCHPOINTS.map((t) => (
              <button key={t.id} type="button" className={t.id === tpId ? "chip active" : "chip"} aria-pressed={t.id === tpId} onClick={() => setTpId(t.id)}>
                {STAGE_LABELS[t.stage]} · {t.label}
              </button>
            ))}
          </div>
          {tp.channel === "conversation" ? (
            <div className="bk-options" role="group" aria-label="Guest message">
              {CONVERSATION_PRESETS.map((p, i) => (
                <button key={p.text} type="button" className={i === topic ? "chip active" : "chip"} aria-pressed={i === topic} onClick={() => setTopic(i)}>
                  “{p.text}”
                </button>
              ))}
            </div>
          ) : null}
          <p className="bk-foot">
            {fmtDate(result.at, true)} · {tp.channel === "call" ? `AI call, at most ${UP_RULES.maxOffersPerCall} read` : tp.channel === "conversation" ? "Inside a conversation the guest started" : tp.standalone ? "Standalone WhatsApp: needs marketing consent" : "Inside a booking message"} · up to {tp.max} offer{tp.max > 1 ? "s" : ""}
          </p>
        </section>

        <section className="case-block">
          <h3>What if</h3>
          <div className="bk-options" role="group" aria-label="What if">
            {WHAT_IFS.map((w) => {
              const on = whatIf.includes(w.id);
              return (
                <button key={w.id} type="button" className={on ? "chip active" : "chip"} aria-pressed={on} onClick={() => setWhatIf(on ? whatIf.filter((x) => x !== w.id) : [...whatIf, w.id])}>
                  {w.label}
                </button>
              );
            })}
          </div>
          <p className="bk-foot">Eligibility is checked at the moment the touchpoint goes out, not when it was scheduled.</p>
        </section>

        <section className="case-block">
          <h3>Signals at this moment</h3>
          <dl className="brief-rows">
            <div className="filled">
              <dt>Weather</dt>
              <dd>{result.weather.text}</dd>
            </div>
            {result.flight.early ? (
              <div className="filled">
                <dt>Arrival</dt>
                <dd>
                  {b.arrival.landing ? `Lands ${b.arrival.landing.slice(-5)}, ${b.arrival.travelMin} min to the hotel: arrives ${result.flight.early.arrives}` : `Stated arrival ${b.arrival.stated} (no flight data, BR-UP-088)`} · check-in {b.checkin}
                </dd>
              </div>
            ) : null}
            {result.flight.departure ? (
              <div className="filled">
                <dt>Departure</dt>
                <dd>
                  Pickup {result.flight.departure.pickup} ({result.flight.departure.workings}) · checkout {b.checkout}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>

        {result.notApplicable ? <p className="bk-banner">{result.notApplicable}</p> : null}
        {result.blocked ? (
          <p className={`bk-banner ${result.blocked.code === "NOT_OFFERED_MOOD" ? "warn" : "critical"}`}>
            <strong>{result.blocked.code}</strong> · {result.blocked.rule}. {result.blocked.reason} {result.disposition ? `(${result.disposition})` : ""}
          </p>
        ) : null}

        {!result.blocked && !result.notApplicable ? (
          <section className="case-block">
            <h3>{result.selected.length ? `Offers that go out · ${result.selected.length}` : "No offer goes out"}</h3>
            <ul className="bk-components">
              {result.selected.map((s) => (
                <li key={s.offer.id} style={{ display: "block" }}>
                  <div className="bk-row-top">
                    <span>
                      <strong>
                        {s.offer.id} · {s.offer.name}
                      </strong>
                      <small>{s.offer.card}</small>
                    </span>
                    <span className={s.channel === "read on the call" ? "status-pill ok" : "status-pill"}>{s.channel}</span>
                  </div>
                  <p className="bk-lede" style={{ margin: "0.35rem 0" }}>
                    <strong>{priceLine(s, b.currency)}</strong> · {s.offer.cancellation}. Price held until {fmtDate(s.holdUntil, true)}.
                  </p>
                  <div className="chips">
                    {s.weights.map((w) => (
                      <span key={w.signal} className="chip">
                        {w.signal} +{w.weight}
                      </span>
                    ))}
                    <span className="chip active">Relevance {s.relevance}</span>
                  </div>
                  {s.note ? <small className="bk-crit neutral">{s.note}</small> : null}
                  {s.channel === "read on the call" ? <small className="bk-crit positive">Agent says: “{s.speakable}”</small> : null}
                </li>
              ))}
            </ul>
            <p className="bk-foot">Ranked by relevance × margin contribution; ties go to the lower price. One offer per category, and a bundle replaces its parts (BR-UP-041, 042).</p>
          </section>
        ) : null}

        {result.suppressed.length > 0 && !result.blocked ? (
          <section className="case-block">
            <h3>Suppressed · {result.suppressed.length}</h3>
            <table className="bk-money">
              <thead>
                <tr>
                  <th>Offer</th>
                  <th>Reason</th>
                  <th>Rule</th>
                </tr>
              </thead>
              <tbody>
                {result.suppressed.map((x) => (
                  <tr key={x.offer.id}>
                    <td>
                      {x.offer.id} · {x.offer.name}
                    </td>
                    <td>
                      <strong>{x.code}</strong>
                      <small className="bk-crit neutral">{x.reason}</small>
                    </td>
                    <td>{x.rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}
      </aside>
    </div>
  );
}
