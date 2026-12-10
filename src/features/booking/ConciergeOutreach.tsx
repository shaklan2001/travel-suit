"use client";

import { useState } from "react";
import { OUTREACH, type OutreachCase } from "../../data/booking-desk";
import { evaluateTrigger, fmtDate, RULES } from "../../data/booking-engine";

const REASON_LABELS: Record<string, string> = {
  ACCEPTED: "Accepted",
  NOT_ELIGIBLE: "Not eligible",
  DUPLICATE: "Duplicate",
  NO_CONSENT: "No consent",
  DNC_BLOCKED: "Do-not-call",
};

const CHANNEL_NAMES: Record<string, string> = { VOICE: "AI call", WHATSAPP: "WhatsApp", EMAIL: "Email", SMS: "SMS" };

function outcomeLabel(item: OutreachCase): string {
  const decision = evaluateTrigger(item.trigger);
  if (!decision.accepted) {
    return REASON_LABELS[decision.reason];
  }
  return item.outcome?.dispositions[0]?.l1 ?? `${CHANNEL_NAMES[decision.channel ?? "VOICE"]} at ${fmtDate(decision.firstAttemptAt ?? item.trigger.receivedAt, true)}`;
}

function pillClass(item: OutreachCase): string {
  const decision = evaluateTrigger(item.trigger);
  if (!decision.accepted) {
    return "status-pill";
  }
  const top = item.outcome?.dispositions[0];
  if (!top) {
    return "status-pill warn";
  }
  return top.criticality === "Positive" ? "status-pill ok" : "status-pill";
}

/** Journey B: a ticket booked in the core system triggers a concierge offer, by call or message. */
export function ConciergeOutreach() {
  const [selected, setSelected] = useState(OUTREACH[0].trigger.contactId);
  const item = OUTREACH.find((o) => o.trigger.contactId === selected) ?? OUTREACH[0];
  const accepted = OUTREACH.filter((o) => evaluateTrigger(o.trigger).accepted).length;

  return (
    <div className="stack">
      <section className="bk-strip" aria-label="Today's triggers">
        <div>
          <strong>{OUTREACH.length}</strong>
          <span>triggers received (IP-01)</span>
        </div>
        <div>
          <strong>{accepted}</strong>
          <span>accepted for outreach</span>
        </div>
        <div>
          <strong>{OUTREACH.length - accepted}</strong>
          <span>rejected with a reason code</span>
        </div>
        <div>
          <strong>
            {RULES.concierge.minHoursBefore} h – {RULES.concierge.maxDaysBefore} d
          </strong>
          <span>eligibility window before departure</span>
        </div>
      </section>
      <div className="bk-desk">
        <section className="bk-list" aria-label="Concierge triggers">
          <ul className="bk-rows">
            {OUTREACH.map((o) => {
              const first = o.trigger.segments[0];
              return (
                <li key={o.trigger.contactId}>
                  <button
                    type="button"
                    className={o.trigger.contactId === item.trigger.contactId ? "bk-row active" : "bk-row"}
                    aria-pressed={o.trigger.contactId === item.trigger.contactId}
                    onClick={() => setSelected(o.trigger.contactId)}
                  >
                    <span className="bk-row-top">
                      <strong>{o.trigger.bookingId}</strong>
                      <span className={pillClass(o)}>{outcomeLabel(o)}</span>
                    </span>
                    <span className="bk-row-title">
                      {o.trigger.name} · {first.from} → {first.to}
                    </span>
                    <span className="bk-row-meta">
                      Departs {fmtDate(first.departure, true)} · {o.trigger.passengers} pax · trigger {fmtDate(o.trigger.receivedAt, true)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <OutreachFile key={item.trigger.contactId} item={item} />
      </div>
    </div>
  );
}

function OutreachFile({ item }: { item: OutreachCase }) {
  const { trigger, outcome } = item;
  const decision = evaluateTrigger(trigger);
  const [showPayload, setShowPayload] = useState(false);

  const payload = outcome
    ? {
        event: "interaction_completed",
        contact_id: trigger.contactId,
        contact_name: trigger.name,
        booking_id: trigger.bookingId,
        channel: outcome.channel,
        bot_id: "VB_CONCIERGE",
        call_type: outcome.channel === "VOICE" ? "Outbound" : null,
        call_connected: outcome.channel === "VOICE",
        call_duration: outcome.durationSec,
        disposition: outcome.dispositions[0].l1,
        disposition_criticality: outcome.dispositions[0].criticality,
        next_actions: outcome.dispositions[0].next,
        call_summary: outcome.summary,
        all_dispositions: outcome.dispositions.map((d) => ({ main_category: d.l1, disposition_criticality: d.criticality, reason: d.l2, next_actions: d.next })),
        extracted_additional_details: outcome.extracted,
        booking: outcome.booking ? { booking_ref: outcome.booking.ref, status: outcome.booking.status, total: outcome.booking.total, payment_link_expires_at: outcome.booking.linkExpires } : null,
      }
    : null;

  return (
    <aside className="case-file bk-file" aria-label={`Trigger ${trigger.contactId}`}>
      <header className="case-file-head">
        <div>
          <p className="kicker accent">Trigger · {trigger.contactId}</p>
          <h2>{trigger.name}</h2>
        </div>
        <span className={decision.accepted ? "status-pill ok" : "status-pill"}>{REASON_LABELS[decision.reason]}</span>
      </header>

      <section className="case-block">
        <h3>Trip from the core system</h3>
        <ul className="bk-payments">
          {trigger.segments.map((segment) => (
            <li key={segment.departure} className="paid">
              <span>
                <strong>
                  {segment.from} → {segment.to} ({segment.toAirport})
                </strong>
                <small>
                  Departs {fmtDate(segment.departure, true)} · arrives {fmtDate(segment.arrival, true)}
                </small>
              </span>
              <em>{trigger.passengers} pax</em>
            </li>
          ))}
        </ul>
        <p className="bk-foot">
          {trigger.language} · {trigger.phone} · consent: WhatsApp {trigger.consent.whatsapp ? "yes" : "no"}, calls {trigger.consent.marketingCalls ? "yes" : "no"}
        </p>
      </section>

      <section className="case-block">
        <h3>Eligibility checks</h3>
        <ul className="agent-status">
          {decision.checks.map((check) => (
            <li key={check.label} className={check.pass ? "done" : "pending"}>
              <i aria-hidden="true" />
              <span>
                <strong>{check.label}</strong>
                <small>{check.detail}</small>
              </span>
              <em>{check.rule}</em>
            </li>
          ))}
        </ul>
      </section>

      <section className={`case-block gate${decision.accepted ? " active" : ""}`}>
        <h3>Channel decision</h3>
        <p>
          {decision.accepted
            ? `${decision.channelReason}. First attempt ${fmtDate(decision.firstAttemptAt ?? trigger.receivedAt, true)}, inside calling hours; up to ${RULES.concierge.voiceAttempts} call attempts over ${RULES.concierge.voiceAttemptDays} days, then the next channel (BR-BK-113 to 115).`
            : `Trigger answered with success: false and reason ${decision.reason}. Nobody is contacted.`}
        </p>
      </section>

      {outcome ? (
        <>
          <section className="case-block">
            <h3>{outcome.channel === "VOICE" ? `Call · ${fmtDate(outcome.startedAt, true)} · ${Math.floor((outcome.durationSec ?? 0) / 60)} min ${(outcome.durationSec ?? 0) % 60} s` : `WhatsApp · ${fmtDate(outcome.startedAt, true)}`}</h3>
            <ol className="bk-script">
              {outcome.stages.map((stage) => (
                <li key={stage.stage}>
                  <span className="bk-stage">{stage.stage}</span>
                  {stage.guest && stage.stage === "Q&A" ? <p className="guest">“{stage.guest}”</p> : null}
                  <p className="agent">{stage.agent}</p>
                  {stage.guest && stage.stage !== "Q&A" ? <p className="guest">“{stage.guest}”</p> : null}
                  <small>{stage.handling}</small>
                </li>
              ))}
            </ol>
          </section>

          <section className="case-block">
            <h3>Post-call summary and dispositions</h3>
            <blockquote className="guest-quote">{outcome.summary}</blockquote>
            <table className="bk-money">
              <thead>
                <tr>
                  <th>L1 disposition</th>
                  <th>L2 details</th>
                  <th>Next action</th>
                </tr>
              </thead>
              <tbody>
                {outcome.dispositions.map((d, index) => (
                  <tr key={d.l1}>
                    <td>
                      {d.l1}
                      {index === 0 ? <span className="bk-tag">Primary</span> : null}
                      <small className={`bk-crit ${d.criticality.toLowerCase()}`}>{d.criticality}</small>
                    </td>
                    <td>{d.l2}</td>
                    <td>{d.next}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="brief-rows">
              {outcome.extracted.map((detail) => (
                <div key={detail.key} className="filled">
                  <dt>{detail.key}</dt>
                  <dd>{detail.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="case-block">
            <div className="bk-row-top">
              <h3>Webhook to the core system (BK-C12)</h3>
              <button type="button" className="ghost-button" onClick={() => setShowPayload((v) => !v)}>
                {showPayload ? "Hide payload" : "Show payload"}
              </button>
            </div>
            <p className="bk-foot">Sent within 2 minutes of the call ending. Idempotent on id + event; failed deliveries retry 5 times (1, 2, 5, 10, 30 min).</p>
            {showPayload ? <pre className="ride-note bk-json">{JSON.stringify(payload, null, 2)}</pre> : null}
          </section>
        </>
      ) : decision.accepted ? (
        <p className="bk-empty">Queued for {CHANNEL_NAMES[decision.channel ?? "WHATSAPP"]} at {fmtDate(decision.firstAttemptAt ?? trigger.receivedAt, true)}.</p>
      ) : null}
    </aside>
  );
}
