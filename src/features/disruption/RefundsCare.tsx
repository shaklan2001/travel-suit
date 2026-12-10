"use client";

import { useState } from "react";
import { CASES, DUBAI_PACKAGE } from "../../data/disruption-desk";
import { careCheck, DR_RULES, marginShare, money, packageTotal, refundFor } from "../../data/disruption-engine";

const SITUATIONS = [
  { key: "whole", label: "Traveller ends the package" },
  { key: "night", label: "First hotel night unused" },
  { key: "transfer", label: "Transfer replaced by a taxi" },
  { key: "pool", label: "Included pool closed 2 days" },
  { key: "activity", label: "Activity cancelled" },
];

/** Refunds, supplier recovery and duty of care, computed from the package's own figures. */
export function RefundsCare() {
  const [situation, setSituation] = useState("night");
  const calc = refundFor(DUBAI_PACKAGE, situation);
  const cur = DUBAI_PACKAGE.currency;
  const share = marginShare(DUBAI_PACKAGE);
  const careCases = CASES.filter((c) => c.care);

  return (
    <div className="stack">
      <section className="case-file">
        <header className="case-file-head">
          <div>
            <p className="kicker accent">Refund calculator · section 8.3</p>
            <h2>Dubai package, {money(packageTotal(DUBAI_PACKAGE), cur)}, paid in full</h2>
          </div>
        </header>
        <table className="bk-money">
          <tbody>
            {DUBAI_PACKAGE.components.map((c) => (
              <tr key={c.id}>
                <td>{c.label}</td>
                <td>{money(c.net, cur)} net</td>
              </tr>
            ))}
            <tr>
              <td>Margin and service</td>
              <td>{money(DUBAI_PACKAGE.margin, cur)}</td>
            </tr>
            <tr className="bk-total">
              <td>Margin share of each component's net cost</td>
              <td>{(share * 100).toFixed(3)}%</td>
            </tr>
          </tbody>
        </table>
        <div className="bk-options" role="group" aria-label="Situation">
          {SITUATIONS.map((s) => (
            <button key={s.key} type="button" className={situation === s.key ? "chip active" : "chip"} aria-pressed={situation === s.key} onClick={() => setSituation(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
        <table className="bk-money">
          <tbody>
            {calc.lines.map((l) => (
              <tr key={l.text}>
                <td>{l.text}</td>
                <td>{money(l.amount, cur)}</td>
              </tr>
            ))}
            <tr className="bk-total">
              <td>Refund to the original payment method</td>
              <td>{money(calc.refund, cur)}</td>
            </tr>
            <tr>
              <td>Or credit voucher ({DR_RULES.voucherBonusPct}%)</td>
              <td>{money(calc.voucher, cur)}</td>
            </tr>
            <tr>
              <td>Supplier recovery claim (net cost)</td>
              <td>{money(calc.recovery, cur)}</td>
            </tr>
          </tbody>
        </table>
        <p className="bk-foot">
          {calc.label}. Rules {calc.rules}. Refunds start within {DR_RULES.refundInitiateDays} business day and complete within {DR_RULES.refundCompleteDays} days, whether or not the supplier has paid the client back. Recovery claims never delay or reduce the guest's refund (BR-DR-055, 057).
        </p>
      </section>

      <section className="section">
        <h2>Duty-of-care tracker</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Case</th>
                <th>Traveller</th>
                <th>Item</th>
                <th>Amount</th>
                <th>Cap</th>
                <th>Paid</th>
                <th>Needs approval</th>
              </tr>
            </thead>
            <tbody>
              {careCases.flatMap((c) =>
                c.care!.map((item) => {
                  const check = careCheck(item, c.currency);
                  return (
                    <tr key={c.id + item.text}>
                      <td className="case-cell">{c.id}</td>
                      <td>{c.guest}</td>
                      <td>
                        {item.text}
                        <small className="bk-crit neutral">{item.mode === "arranged" ? "Arranged" : "Reimburse"}</small>
                      </td>
                      <td>{money(item.amount, c.currency)}</td>
                      <td>{money(item.cap, c.currency)}</td>
                      <td>{money(check.paid, c.currency)}</td>
                      <td>{check.needsApproval > 0 ? <span className="status-pill warn">{money(check.needsApproval, c.currency)}</span> : "–"}</td>
                    </tr>
                  );
                }),
              )}
            </tbody>
          </table>
        </div>
        <p className="bk-foot">
          Stranded means no onward travel or bed for the night, or an airport delay over {DR_RULES.strandedDelayH} hours. Caps: hotel {money(DR_RULES.care.hotelCap, "EUR")} per room per night within {DR_RULES.care.hotelRadiusKm} km, meals {money(DR_RULES.care.mealCap, "EUR")} per person per {DR_RULES.care.mealWindowH}-hour window, transport {money(DR_RULES.care.transportCap, "EUR")} per trip. Receipts reimbursed within {DR_RULES.care.reimburseDays} days.
        </p>
      </section>
    </div>
  );
}
