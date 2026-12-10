"use client";

import { useState } from "react";
import { ARRIVALS, AUTHORITY_REPORTS, contextFor, REVIEW_REASONS } from "../../data/prearrival-desk";
import { fmtDate, PA_RULES, verifyGuest, VERIF_LABELS, type VerifState } from "../../data/prearrival-engine";
import { verifPill } from "./pills";

interface Case {
  key: string;
  ref: string;
  property: string;
  guestName: string;
  arrive: string;
  state: VerifState;
}

const CASES: Case[] = ARRIVALS.flatMap((a) =>
  a.guests
    .filter((g) => g.verification === "needs_review" && g.doc)
    .map((g) => ({ key: `${a.ref}-${g.name}`, ref: a.ref, property: a.title, guestName: g.name, arrive: a.arrive, state: g.verification })),
);

/** The review queue: borderline cases a person decides, always before the guest arrives. */
export function VerificationReview() {
  const [decisions, setDecisions] = useState<Record<string, { state: VerifState; reason: string }>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const waiting = CASES.filter((c) => !decisions[c.key]).length;

  return (
    <div className="stack">
      <section className="bk-strip" aria-label="Review queue summary">
        <div>
          <strong>{waiting}</strong>
          <span>waiting for a reviewer</span>
        </div>
        <div>
          <strong>{PA_RULES.reviewSlaHours} h</strong>
          <span>review SLA, always before arrival</span>
        </div>
        <div>
          <strong>96%</strong>
          <span>reviews decided within SLA this week</span>
        </div>
        <div>
          <strong>{AUTHORITY_REPORTS.length}</strong>
          <span>authority reports open</span>
        </div>
      </section>

      {CASES.map((c) => {
        const arrival = ARRIVALS.find((a) => a.ref === c.ref)!;
        const guest = arrival.guests.find((g) => g.name === c.guestName)!;
        const result = verifyGuest(guest, contextFor(arrival, guest))!;
        const decided = decisions[c.key];
        const reason = reasons[c.key] ?? REVIEW_REASONS.approve[0];
        return (
          <article key={c.key} className="case-file">
            <header className="case-file-head">
              <div>
                <p className="kicker accent">
                  {c.ref} · {c.property}
                </p>
                <h2>{c.guestName}</h2>
              </div>
              <span className={verifPill(decided ? decided.state : c.state)}>{VERIF_LABELS[decided ? decided.state : c.state]}</span>
            </header>
            <p className="bk-foot" style={{ margin: 0 }}>
              Arrives {fmtDate(c.arrive)}. Submitted {guest.doc!.type} {guest.doc!.numberMasked}. The reviewer sees the images, extracted data, checks and reasons.
            </p>
            <ul className="agent-status">
              {result.checks.map((k) => (
                <li key={k.id} className={k.outcome === "pass" ? "done" : k.outcome === "skipped" ? "skipped" : "pending"}>
                  <i aria-hidden="true" />
                  <span>
                    <strong>{k.name}</strong>
                    <small>{k.detail}</small>
                  </span>
                  <em>{k.outcome === "pass" ? "Pass" : k.outcome === "review" ? "Needs a look" : k.outcome === "fail" ? "Fail" : "Skipped"}</em>
                </li>
              ))}
            </ul>
            {decided ? (
              <p className="bk-banner">
                Decided: {VERIF_LABELS[decided.state]}, reason “{decided.reason}”. Written to the audit log and sent to the PMS pre-registration. The booking name is kept; the name on the ID is stored on the registration (EX-PA-004).
              </p>
            ) : (
              <div className="case-block gate active">
                <h3>Human gate · Verification reviewer</h3>
                <div className="bk-options" role="group" aria-label="Reason code">
                  {[...REVIEW_REASONS.approve, ...REVIEW_REASONS.reject].map((r) => (
                    <button key={r} type="button" className={reason === r ? "chip active" : "chip"} aria-pressed={reason === r} onClick={() => setReasons({ ...reasons, [c.key]: r })}>
                      {r}
                    </button>
                  ))}
                </div>
                <div className="bk-options">
                  <button type="button" className="primary-button" onClick={() => setDecisions({ ...decisions, [c.key]: { state: "review_passed", reason } })}>
                    Approve
                  </button>
                  <button type="button" className="ghost-button" onClick={() => setDecisions({ ...decisions, [c.key]: { state: "failed", reason } })}>
                    Reject, verify at desk
                  </button>
                </div>
                <p className="bk-foot">A reason code is required with every decision (BR-PA-053). The guest is never told the exact reason for a rejection.</p>
              </div>
            )}
          </article>
        );
      })}

      <section className="section">
        <h2>Authority reports</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Country · report</th>
                <th>Guest</th>
                <th>Booking</th>
                <th>Due</th>
                <th>Filing</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {AUTHORITY_REPORTS.map((r) => (
                <tr key={r.id}>
                  <td className="case-cell">{r.id}</td>
                  <td>
                    {r.country} · {r.report}
                  </td>
                  <td>{r.guest}</td>
                  <td>{r.booking}</td>
                  <td>{r.due}</td>
                  <td>{r.mode}</td>
                  <td>
                    <span className={r.status === "filed" ? "status-pill ok" : r.status === "due" ? "status-pill warn" : "status-pill"}>{r.status === "queued" ? "Queued for check-in" : r.status === "due" ? "Waiting for desk verification" : "Filed"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="bk-foot">Reports are prepared from verified data at check-in and filed through the authority adapter, or exported for manual filing. An alert goes to the front office manager {PA_RULES.authorityAlertHours} hours before a deadline (BR-PA-068).</p>
      </section>
    </div>
  );
}
