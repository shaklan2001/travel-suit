"use client";

import { useState } from "react";
import { LR_PERF } from "../../data/loyalty-desk";
import {
  adjustmentNeedsApproval,
  CALL_SCRIPTS,
  expiryCall,
  LR_RULES,
  priceDrop,
  quoteRecovery,
  retroCredit,
  tierClose,
  TRIGGERS,
} from "../../data/loyalty-engine";

const inputStyle = { width: "6rem", padding: "0.3rem 0.5rem", borderRadius: "0.45rem", border: "1px solid var(--line)", font: "inherit" } as const;

/** W-LR-03 Triggers and W-LR-06 Contact policy, with AC boundary tester. */
export function TriggersPolicy() {
  const [quoteInr, setQuoteInr] = useState(8300);
  const [expiring, setExpiring] = useState(5000);
  const [dropWatched, setDropWatched] = useState(10000);
  const [dropCurrent, setDropCurrent] = useState(9000);
  const [nightsShort, setNightsShort] = useState(3);
  const [monthsLeft, setMonthsLeft] = useState(3);
  const [msgsUsed, setMsgsUsed] = useState(3);
  const [adjustPts, setAdjustPts] = useState(2500);
  const [retroDays, setRetroDays] = useState(30);
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() => Object.fromEntries(TRIGGERS.map((t) => [t.id, true])));

  const quote = quoteRecovery({ valueInr: quoteInr, expiredAt: "2026-10-07T18:00" }, "2026-10-08T11:00", { callConsent: true });
  const exp = expiryCall(expiring);
  const drop = priceDrop(dropWatched, dropCurrent);
  const yearEnd = (() => {
    const d = new Date(Date.UTC(2026, 9, 8));
    d.setUTCMonth(d.getUTCMonth() + monthsLeft);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  })();
  const close = tierClose({ tier: "Silver", nightsThisYear: LR_RULES.tierNights.Gold - nightsShort }, "2026-10-08", yearEnd);
  const adjust = adjustmentNeedsApproval(adjustPts);
  const joinAt = (() => {
    const base = new Date(Date.UTC(2026, 8, 8));
    base.setUTCDate(base.getUTCDate() + retroDays);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${base.getUTCFullYear()}-${pad(base.getUTCMonth() + 1)}-${pad(base.getUTCDate())}`;
  })();
  const retroClean = retroCredit("2026-09-08", joinAt);
  const budgetOk = msgsUsed < LR_RULES.maxMarketingMsgs30d;

  const num = (v: number, set: (n: number) => void, label: string) => (
    <input type="number" aria-label={label} value={v} onChange={(e) => set(Number(e.target.value))} style={inputStyle} />
  );

  return (
    <div className="stack">
      <section className="section">
        <h2>Try the thresholds</h2>
        <p className="bk-foot">Inputs sit on the acceptance boundaries. Change a value and the result updates.</p>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Rule</th>
                <th>Input</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Quote recovery (AC-LR-007)</td>
                <td>Quote INR {num(quoteInr, setQuoteInr, "Quote value INR")} (99 USD ≈ 8,217 · 100 USD = 8,300)</td>
                <td>
                  <strong>{quote.sendWhatsApp ? "ET-01 sent once" : "Not sent"}</strong>
                  <small className="bk-crit neutral">{quote.why}</small>
                </td>
              </tr>
              <tr>
                <td>Points expiring call (AC-LR-009)</td>
                <td>Expiring {num(expiring, setExpiring, "Expiring points")}</td>
                <td>
                  <strong>{exp.call ? "WhatsApp + CALL-LR2" : "WhatsApp only"}</strong>
                  <small className="bk-crit neutral">{exp.why}</small>
                </td>
              </tr>
              <tr>
                <td>Price drop (AC-LR-010)</td>
                <td>
                  Watched {num(dropWatched, setDropWatched, "Watched price")} → current {num(dropCurrent, setDropCurrent, "Current price")}
                </td>
                <td>
                  <strong>{drop.send ? "ET-12" : "No alert"}</strong>
                  <small className="bk-crit neutral">{drop.why}</small>
                </td>
              </tr>
              <tr>
                <td>Tier close (AC-LR-008)</td>
                <td>
                  {num(nightsShort, setNightsShort, "Nights short")} nights short, {num(monthsLeft, setMonthsLeft, "Months left")} months left
                </td>
                <td>
                  <strong>{close.send ? "ET-05 sent" : "Not sent"}</strong>
                  <small className="bk-crit neutral">{close.why}</small>
                </td>
              </tr>
              <tr>
                <td>Shared budget (AC-LR-026)</td>
                <td>Marketing messages already used {num(msgsUsed, setMsgsUsed, "Messages used")}</td>
                <td>
                  <strong>{budgetOk ? "Next message sent" : "5th not sent"}</strong>
                  <small className="bk-crit neutral">
                    Cap {LR_RULES.maxMarketingMsgs30d} per 30 days across Upsell and Loyalty (BR-LR-092).
                  </small>
                </td>
              </tr>
              <tr>
                <td>Adjustment (AC-LR-025)</td>
                <td>Points {num(adjustPts, setAdjustPts, "Adjustment points")}</td>
                <td>
                  <strong>{adjust.needsApproval ? "Needs supervisor" : "Applied"}</strong>
                  <small className="bk-crit neutral">{adjust.why}</small>
                </td>
              </tr>
              <tr>
                <td>Retro-credit (AC-LR-013)</td>
                <td>Days after stay {num(retroDays, setRetroDays, "Days before joining")}</td>
                <td>
                  <strong>{retroClean.credited ? "Credited" : "Not credited"}</strong>
                  <small className="bk-crit neutral">{retroClean.why}</small>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Triggers</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>On</th>
                <th>ID</th>
                <th>Name</th>
                <th>Type</th>
                <th>Channel</th>
                <th>Fires</th>
                <th>Template</th>
              </tr>
            </thead>
            <tbody>
              {TRIGGERS.map((t) => (
                <tr key={t.id}>
                  <td>
                    <button
                      type="button"
                      className={enabled[t.id] ? "chip active" : "chip"}
                      aria-pressed={enabled[t.id]}
                      aria-label={`${t.id} ${enabled[t.id] ? "on" : "off"}`}
                      onClick={() => setEnabled({ ...enabled, [t.id]: !enabled[t.id] })}
                    >
                      {enabled[t.id] ? "On" : "Off"}
                    </button>
                  </td>
                  <td>{t.id}</td>
                  <td>{t.name}</td>
                  <td>
                    <span className={t.type === "service" ? "status-pill ok" : "status-pill warn"}>{t.type}</span>
                  </td>
                  <td>{t.channel}</td>
                  <td>{t.fires}</td>
                  <td>{t.template}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Contact policy</h2>
        <dl className="brief-rows">
          <div className="filled">
            <dt>Marketing messages</dt>
            <dd>{LR_RULES.maxMarketingMsgs30d} per 30 days, shared with Upsell (BR-LR-092)</dd>
          </div>
          <div className="filled">
            <dt>Marketing calls</dt>
            <dd>
              {LR_RULES.maxMarketingCalls90d} per 90 days · {LR_RULES.marketingCallWindow} (BR-LR-094)
            </dd>
          </div>
          <div className="filled">
            <dt>Service messages</dt>
            <dd>{LR_RULES.maxServiceMsgs7d} per 7 days (BR-LR-093)</dd>
          </div>
          <div className="filled">
            <dt>Holdout</dt>
            <dd>{LR_RULES.holdoutPct}% per trigger (BR-LR-096)</dd>
          </div>
          <div className="filled">
            <dt>STOP</dt>
            <dd>Removes marketing only; service continues (BR-LR-095)</dd>
          </div>
        </dl>
      </section>

      <section className="section">
        <h2>Call scripts</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Script</th>
                <th>Trigger</th>
                <th>Type</th>
                <th>Steps</th>
              </tr>
            </thead>
            <tbody>
              {CALL_SCRIPTS.map((c) => (
                <tr key={c.id}>
                  <td>
                    {c.id} · {c.name}
                  </td>
                  <td>{c.trigger}</td>
                  <td>{c.type}</td>
                  <td>{c.steps.join(" → ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Holdout results</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Trigger</th>
                <th>Sent</th>
                <th>Holdout</th>
                <th>Book rate sent</th>
                <th>Book rate holdout</th>
              </tr>
            </thead>
            <tbody>
              {LR_PERF.holdout.map((h) => (
                <tr key={h.trigger}>
                  <td>{h.trigger}</td>
                  <td>{h.sent}</td>
                  <td>{h.holdout}</td>
                  <td>{h.bookRateSent}</td>
                  <td>{h.bookRateHoldout}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
