"use client";

import { useState } from "react";
import { SALES, type SaleState } from "../../data/upsell-desk";
import { fmtDate, money } from "../../data/upsell-engine";

const STATE_LABELS: Record<SaleState, string> = {
  payment_pending: "Payment pending",
  confirmed: "Confirmed",
  delivered: "Delivered",
  expired: "Expired",
  cancelled: "Not charged",
  refunded: "Refunded",
};

const FILTERS: { id: string; label: string; states: SaleState[] }[] = [
  { id: "due", label: "Due today", states: ["confirmed", "payment_pending"] },
  { id: "exceptions", label: "Exceptions", states: ["cancelled", "refunded", "expired"] },
  { id: "all", label: "All", states: ["payment_pending", "confirmed", "delivered", "expired", "cancelled", "refunded"] },
];

/** W-UP-06 Fulfilment queue: sold upsells due today, and the ones that could not be delivered. */
export function Fulfilment() {
  const [filter, setFilter] = useState("due");
  const [delivered, setDelivered] = useState<string[]>([]);
  const stateOf = (id: string, state: SaleState): SaleState => (delivered.includes(id) ? "delivered" : state);
  const f = FILTERS.find((x) => x.id === filter)!;
  const rows = SALES.filter((s) => f.states.includes(stateOf(s.id, s.state)));

  return (
    <div className="stack">
      <section className="bk-strip" aria-label="Today">
        <div>
          <strong>{SALES.filter((s) => s.state === "confirmed" && !delivered.includes(s.id)).length}</strong>
          <span>to fulfil today</span>
        </div>
        <div>
          <strong>{SALES.filter((s) => s.state === "payment_pending").length}</strong>
          <span>waiting for payment</span>
        </div>
        <div>
          <strong>{SALES.filter((s) => s.exception).length}</strong>
          <span>exceptions handled</span>
        </div>
        <div>
          <strong>{money(SALES.filter((s) => ["confirmed", "delivered"].includes(stateOf(s.id, s.state))).reduce((t, s) => t + s.amount, 0), "INR")}</strong>
          <span>paid and kept</span>
        </div>
      </section>

      <div className="segmented" role="tablist" aria-label="Sales filter">
        {FILTERS.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={filter === x.id} onClick={() => setFilter(x.id)}>
            {x.label} <b>{SALES.filter((s) => x.states.includes(stateOf(s.id, s.state))).length}</b>
          </button>
        ))}
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Sale</th>
              <th>Guest</th>
              <th>Offer</th>
              <th>Due</th>
              <th>Team</th>
              <th>Amount</th>
              <th>State</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const st = stateOf(s.id, s.state);
              return (
                <tr key={s.id}>
                  <td className="case-cell">{s.id}</td>
                  <td>
                    {s.guest}
                    <small className="bk-crit neutral">{s.booking}</small>
                  </td>
                  <td>
                    {s.offer}
                    <small className="bk-crit neutral">
                      {s.note}
                      {s.exception ? ` (${s.exception})` : ""}
                    </small>
                  </td>
                  <td>{fmtDate(s.due, true)}</td>
                  <td>{s.team}</td>
                  <td>{s.amount ? money(s.amount, s.currency) : "–"}</td>
                  <td>
                    <span className={st === "delivered" || st === "confirmed" ? "status-pill ok" : st === "payment_pending" ? "status-pill warn" : "status-pill"}>{STATE_LABELS[st]}</span>
                  </td>
                  <td>
                    {st === "confirmed" ? (
                      <button type="button" className="ghost-button" onClick={() => setDelivered([...delivered, s.id])}>
                        Mark delivered
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="bk-foot">
        A paid offer that can't be delivered is refunded in full automatically, with an apology and a goodwill gesture within the duty manager's authority (BR-UP-064). Offers that can't be guaranteed are sold as requests and charged only when delivered (BR-UP-063). Unpaid acceptances expire when the 24-hour hold ends and the stock is released (BR-UP-047).
      </p>
    </div>
  );
}
