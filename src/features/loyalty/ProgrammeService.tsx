"use client";

import { useState } from "react";
import { MEMBER_SERVICE, MERGE_QUEUE } from "../../data/loyalty-desk";
import {
  adjustmentNeedsApproval,
  earnPayload,
  earnPoints,
  expireLots,
  money,
  redeemQuote,
  RULE_TABLE,
  TIERS,
  type Tier,
} from "../../data/loyalty-engine";

const inputStyle = { width: "6rem", padding: "0.3rem 0.5rem", borderRadius: "0.45rem", border: "1px solid var(--line)", font: "inherit" } as const;

/** W-LR-04 Programme rules and W-LR-05 Member service. */
export function ProgrammeService() {
  const [tier, setTier] = useState<Tier>("Gold");
  const [room, setRoom] = useState(33500);
  const [extras, setExtras] = useState(6000);
  const [pkg, setPkg] = useState(0);
  const [tax, setTax] = useState(7000);
  const [balance, setBalance] = useState(4200);
  const [bookingTotal, setBookingTotal] = useState(18000);
  const [approved, setApproved] = useState<string[]>([]);
  const [mergeConfirm, setMergeConfirm] = useState(false);

  const earned = earnPoints(
    [
      { category: "ROOM", amount: room },
      { category: "EXTRAS", amount: extras },
      { category: "PACKAGES", amount: pkg },
      { category: "TAX", amount: tax },
    ],
    tier,
  );
  const payload = earnPayload("MBR-0041872", "GBA3N7RS-STAY-1", [
    { category: "ROOM", amount: room },
    { category: "EXTRAS", amount: extras },
  ], tier, "INR", "2028-12-24");
  const redeem = redeemQuote(balance, bookingTotal);
  const lots = expireLots(
    [
      { points: 1000, earnedAt: "2025-01-15", expiresAt: "2027-01-15" },
      { points: 500, earnedAt: "2025-03-10", expiresAt: "2027-03-10" },
    ],
    "2027-02-01",
  );

  const num = (v: number, set: (n: number) => void, label: string) => (
    <input type="number" aria-label={label} value={v} onChange={(e) => set(Number(e.target.value))} style={inputStyle} />
  );

  return (
    <div className="stack">
      <section className="section">
        <h2>Tiers</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tier</th>
                <th>Qualification</th>
                <th>Benefits</th>
              </tr>
            </thead>
            <tbody>
              {TIERS.map((t) => (
                <tr key={t.tier}>
                  <td>{t.tier}</td>
                  <td>{t.qualification}</td>
                  <td>{t.benefits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Earning calculator</h2>
        <p className="bk-foot">Defaults to the BRD worked example: Gold, room INR 33,500, spa INR 6,000 → 2,962.</p>
        <div className="bk-options" role="group" aria-label="Tier">
          {(["Member", "Silver", "Gold", "Platinum"] as Tier[]).map((t) => (
            <button key={t} type="button" className={t === tier ? "chip active" : "chip"} aria-pressed={t === tier} onClick={() => setTier(t)}>
              {t}
            </button>
          ))}
        </div>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Line</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Room</td>
                <td>{num(room, setRoom, "Room amount")}</td>
              </tr>
              <tr>
                <td>Extras</td>
                <td>{num(extras, setExtras, "Extras amount")}</td>
              </tr>
              <tr>
                <td>Packages</td>
                <td>{num(pkg, setPkg, "Package amount")}</td>
              </tr>
              <tr>
                <td>Tax (no points)</td>
                <td>{num(tax, setTax, "Tax amount")}</td>
              </tr>
              <tr>
                <td>
                  <strong>Total points</strong>
                </td>
                <td>
                  <strong>{earned.total.toLocaleString("en-IN")}</strong>
                  <small className="bk-crit neutral">{earned.why}</small>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <pre className="bk-foot" style={{ whiteSpace: "pre-wrap" }}>
          {JSON.stringify(payload, null, 2)}
        </pre>
      </section>

      <section className="section">
        <h2>Redemption calculator</h2>
        <p className="bk-foot">Defaults: 4,200 points on a booking of INR 18,000.</p>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Input</th>
                <th>Value</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Balance</td>
                <td>{num(balance, setBalance, "Points balance")}</td>
                <td rowSpan={2}>
                  <strong>{redeem.offered ? `${redeem.pointsUsed.toLocaleString("en-IN")} points` : "Not offered"}</strong>
                  {redeem.offered ? (
                    <>
                      {" "}
                      · {money(redeem.pointsUsed, "INR")} off · {money(redeem.cashByLink, "INR")} by link
                    </>
                  ) : null}
                  <small className="bk-crit neutral">{redeem.why}</small>
                </td>
              </tr>
              <tr>
                <td>Booking total</td>
                <td>{num(bookingTotal, setBookingTotal, "Booking total")}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Lot expiry example</h2>
        <p className="bk-lede">{lots.why}</p>
        <p className="bk-foot">
          Expired {lots.expired.reduce((s, l) => s + l.points, 0).toLocaleString("en-IN")} · Remaining{" "}
          {lots.remaining.reduce((s, l) => s + l.points, 0).toLocaleString("en-IN")} (AC-LR-021)
        </p>
      </section>

      <section className="section">
        <h2>Member service</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Member</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {MEMBER_SERVICE.map((item) => {
                const adj = item.kind === "adjustment" ? adjustmentNeedsApproval(item.points) : null;
                const isApproved = approved.includes(item.id);
                return (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                      <small className="bk-crit neutral">{item.detail}</small>
                    </td>
                    <td>{item.member}</td>
                    <td>
                      <span className={isApproved ? "status-pill ok" : item.status === "Blocked" ? "status-pill critical" : "status-pill warn"}>
                        {isApproved ? "Approved" : item.status}
                      </span>
                    </td>
                    <td>
                      {adj?.needsApproval && !isApproved ? (
                        <button type="button" className="primary-button" onClick={() => setApproved([...approved, item.id])}>
                          Approve
                        </button>
                      ) : item.kind === "claim" ? (
                        <span className="bk-foot">SLA 3 business days</span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="case-block gate active" style={{ marginTop: "1rem" }}>
          <h3>Merge queue</h3>
          {MERGE_QUEUE.map((m) => (
            <p key={`${m.a}-${m.b}`}>
              {m.a} ↔ {m.b}: {m.reason}. {m.status}.
            </p>
          ))}
          {!mergeConfirm ? (
            <button type="button" className="primary-button" onClick={() => setMergeConfirm(true)}>
              Confirm merge
            </button>
          ) : (
            <p className="bk-crit positive">Merge confirmed — points, history and the higher tier are combined.</p>
          )}
        </div>
      </section>

      <section className="section">
        <h2>Rules</h2>
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Rule</th>
                <th>Default</th>
                <th>Mode</th>
              </tr>
            </thead>
            <tbody>
              {RULE_TABLE.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.rule}</td>
                  <td>{r.value}</td>
                  <td>
                    <span className={r.mode === "Fixed" ? "status-pill" : r.mode === "Toggle" ? "status-pill warn" : "status-pill ok"}>{r.mode}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
