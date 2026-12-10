"use client";

import { useMemo, useState } from "react";
import { BOOKINGS } from "../../data/booking-desk";
import {
  addDays,
  cancelQuote,
  CHANNEL_LABELS,
  changeQuote,
  commsPlan,
  DESK_NOW,
  displayTotal,
  fmtDate,
  fromMs,
  money,
  paidOf,
  scheduleOf,
  STATE_LABELS,
  stayFreeUntil,
  toMs,
  totalsOf,
  type Booking,
  type BookingState,
} from "../../data/booking-engine";

type ListFilter = "action" | "live" | "closed" | "all";
type Tool = "change" | "cancel" | "messages" | "history";

const ACTION_STATES: BookingState[] = ["held", "pending_payment", "on_request"];
const CLOSED_STATES: BookingState[] = ["cancelled", "expired", "completed", "no_show"];

function needsAction(booking: Booking): boolean {
  return ACTION_STATES.includes(booking.state) || booking.payments.some((p) => p.status === "overdue");
}

const FILTERS: { id: ListFilter; label: string; test: (b: Booking) => boolean }[] = [
  { id: "action", label: "Needs action", test: needsAction },
  { id: "live", label: "Confirmed", test: (b) => !CLOSED_STATES.includes(b.state) && !needsAction(b) },
  { id: "closed", label: "Closed", test: (b) => CLOSED_STATES.includes(b.state) },
  { id: "all", label: "All", test: () => true },
];

function statePillClass(booking: Booking): string {
  if (booking.payments.some((p) => p.status === "overdue")) {
    return "status-pill critical";
  }
  if (ACTION_STATES.includes(booking.state)) {
    return "status-pill warn";
  }
  if (booking.state === "confirmed" || booking.state === "in_stay") {
    return "status-pill ok";
  }
  return "status-pill";
}

function minutesLeft(until: string): number {
  return Math.round((toMs(until) - toMs(DESK_NOW)) / 60000);
}

/** The booking desk: every booking on every channel, priced and policed by one engine. */
export function BookingDesk() {
  const [filter, setFilter] = useState<ListFilter>("action");
  const [selected, setSelected] = useState(BOOKINGS[0].ref);
  const listed = BOOKINGS.filter(FILTERS.find((f) => f.id === filter)!.test);
  const booking = BOOKINGS.find((b) => b.ref === selected) ?? BOOKINGS[0];

  return (
    <div className="bk-desk">
      <section className="bk-list" aria-label="Bookings">
        <div className="segmented" role="tablist" aria-label="Booking filter">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => {
                setFilter(f.id);
                const first = BOOKINGS.find(f.test);
                if (first) {
                  setSelected(first.ref);
                }
              }}
            >
              {f.label} <b>{BOOKINGS.filter(f.test).length}</b>
            </button>
          ))}
        </div>
        <ul className="bk-rows">
          {listed.map((b) => {
            const totals = totalsOf(b);
            return (
              <li key={b.ref}>
                <button type="button" className={b.ref === booking.ref ? "bk-row active" : "bk-row"} onClick={() => setSelected(b.ref)} aria-pressed={b.ref === booking.ref}>
                  <span className="bk-row-top">
                    <strong>{b.ref}</strong>
                    <span className={statePillClass(b)}>{b.payments.some((p) => p.status === "overdue") ? "Balance overdue" : STATE_LABELS[b.state]}</span>
                  </span>
                  <span className="bk-row-title">{b.title}</span>
                  <span className="bk-row-meta">
                    {b.leadGuest} · {fmtDate(b.start)}–{fmtDate(b.end)} · {money(totals.total, b.currency)}
                  </span>
                  <span className="bk-row-meta">{CHANNEL_LABELS[b.channel]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <BookingFile key={booking.ref} booking={booking} />
    </div>
  );
}

function BookingFile({ booking }: { booking: Booking }) {
  const isClosed = CLOSED_STATES.includes(booking.state);
  const [tool, setTool] = useState<Tool>(isClosed ? "messages" : booking.changeOptions.length > 0 ? "change" : "cancel");
  const totals = totalsOf(booking);
  const schedule = scheduleOf(booking);
  const paid = paidOf(booking);
  const fx = displayTotal(booking);
  const freeUntil = stayFreeUntil(booking);

  const facts: [string, string][] = [
    ["Lead guest", booking.leadGuest],
    ["Phone", booking.phone],
    ["Party", booking.party],
    ["Language", booking.language],
    [booking.stay ? "Stay" : "Travel", `${fmtDate(booking.start)} → ${fmtDate(booking.end)}`],
    ["Booked", `${fmtDate(booking.bookedAt, true)} · ${CHANNEL_LABELS[booking.channel]}`],
  ];
  if (booking.stay) {
    facts.push(["Room", `${booking.stay.roomType} · ${booking.stay.ratePlan}`]);
    facts.push(["Cancellation", booking.stay.policy.kind === "nonref" ? "Non-refundable" : `Free until ${freeUntil ? fmtDate(freeUntil, true) : "—"} (property time)`]);
  }

  return (
    <aside className="case-file bk-file" aria-label={`Booking ${booking.ref}`}>
      <header className="case-file-head">
        <div>
          <p className="kicker accent">{booking.stay ? `${booking.stay.property}, ${booking.stay.city}` : booking.pkg?.name}</p>
          <h2>{booking.ref}</h2>
        </div>
        <span className={statePillClass(booking)}>{STATE_LABELS[booking.state]}</span>
      </header>

      {booking.state === "held" && booking.holdExpires ? (
        <p className="bk-banner warn">Hold ends at {fmtDate(booking.holdExpires, true)}: {minutesLeft(booking.holdExpires)} minutes left. Inventory and price are held until then (BR-BK-030).</p>
      ) : null}
      {booking.note ? <p className={`bk-banner${booking.payments.some((p) => p.status === "overdue") ? " critical" : ""}`}>{booking.note}</p> : null}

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
        <h3>Price, as quoted and stored</h3>
        <table className="bk-money">
          <tbody>
            {totals.lines.map((line) => (
              <tr key={line.label}>
                <td>{line.label}</td>
                <td>{money(line.amount, booking.currency)}</td>
              </tr>
            ))}
            <tr className="bk-total">
              <td>Total payable, incl. taxes</td>
              <td>{money(totals.total, booking.currency)}</td>
            </tr>
          </tbody>
        </table>
        {fx ? <p className="bk-foot">Shown to the guest as {fx} (BR-BK-023).</p> : null}
      </section>

      {booking.pkg ? (
        <section className="case-block">
          <h3>Components</h3>
          <ul className="bk-components">
            {booking.pkg.components.map((component) => (
              <li key={component.id}>
                <span>
                  <strong>{component.label}</strong>
                  <small>
                    {component.supplier} · {fmtDate(component.at, true)} · {component.confirmation === "instant" ? "instant" : "on request"}
                  </small>
                </span>
                <span className={component.status === "confirmed" ? "status-pill ok" : component.status === "awaiting_supplier" ? "status-pill warn" : "status-pill"}>
                  {component.status === "awaiting_supplier" ? "Awaiting supplier" : component.status === "confirmed" ? "Confirmed" : component.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="case-block">
        <h3>Payments</h3>
        <ul className="bk-payments">
          {booking.payments.map((payment, index) => (
            <li key={`${payment.type}-${index}`} className={payment.status}>
              <span>
                <strong>{payment.type === "full" ? "Full payment" : payment.type[0].toUpperCase() + payment.type.slice(1)}</strong>
                <small>
                  {payment.status === "paid" && payment.at ? `Paid ${fmtDate(payment.at, true)}${payment.ref ? ` · ${payment.ref}` : ""}` : null}
                  {payment.status === "link_sent" && payment.due ? `Link sent on WhatsApp · expires ${fmtDate(payment.due, true)}` : null}
                  {payment.status === "due" && payment.due ? `Due ${fmtDate(payment.due, true)}` : null}
                  {payment.status === "overdue" && payment.due ? `Was due ${fmtDate(payment.due, true)}` : null}
                </small>
              </span>
              <em>{money(payment.type === "refund" ? -payment.amount : payment.amount, booking.currency)}</em>
            </li>
          ))}
        </ul>
        <p className="bk-foot">{schedule.note} Paid so far: {money(paid, booking.currency)}.</p>
      </section>

      <div className="segmented" role="tablist" aria-label="Booking tools">
        {(["change", "cancel", "messages", "history"] as Tool[]).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tool === t} onClick={() => setTool(t)}>
            {t === "change" ? "Price a change" : t === "cancel" ? "Price a cancellation" : t === "messages" ? "Messages" : "Versions"}
          </button>
        ))}
      </div>

      {tool === "change" ? <ChangeTool booking={booking} disabled={isClosed} /> : null}
      {tool === "cancel" ? <CancelTool booking={booking} disabled={isClosed} /> : null}
      {tool === "messages" ? <MessagesTool booking={booking} /> : null}
      {tool === "history" ? <HistoryTool booking={booking} /> : null}
    </aside>
  );
}

function ChangeTool({ booking, disabled }: { booking: Booking; disabled: boolean }) {
  const [optionId, setOptionId] = useState(booking.changeOptions[0]?.id ?? "");
  const option = booking.changeOptions.find((o) => o.id === optionId);
  if (disabled) {
    return <p className="bk-empty">This booking is {STATE_LABELS[booking.state].toLowerCase()}. Nothing can be changed.</p>;
  }
  if (booking.state === "held" || booking.state === "pending_payment") {
    return <p className="bk-empty">Not yet confirmed. The guest can change the search on WhatsApp before paying; the hold is re-quoted.</p>;
  }
  if (!option) {
    return <p className="bk-empty">{booking.stay?.policy.kind === "nonref" ? "Non-refundable rate: only names and add-ons can change (BR-BK-061)." : "No change requested on this booking."}</p>;
  }
  const quote = changeQuote(booking, option, DESK_NOW);
  return (
    <section className="case-block bk-tool">
      <div className="bk-options" role="group" aria-label="Change requested">
        {booking.changeOptions.map((o) => (
          <button key={o.id} type="button" className={o.id === optionId ? "chip active" : "chip"} aria-pressed={o.id === optionId} onClick={() => setOptionId(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
      <table className="bk-money">
        <tbody>
          {quote.lines.map((line) => (
            <tr key={line.label} className={line.muted ? "muted" : undefined}>
              <td>{line.label}</td>
              <td>{money(line.amount, booking.currency)}</td>
            </tr>
          ))}
          <tr className="bk-total">
            <td>Difference to the guest</td>
            <td>{money(quote.difference, booking.currency)}</td>
          </tr>
          <tr>
            <td>New total</td>
            <td>{money(quote.newTotal, booking.currency)}</td>
          </tr>
        </tbody>
      </table>
      {quote.notes.map((note) => (
        <p key={note} className="bk-foot">{note}</p>
      ))}
      <p className="bk-foot"><strong>Collection:</strong> {quote.collect}</p>
      <div className={`case-block gate${quote.staffReason ? " active" : ""}`}>
        <h3>{quote.staffReason ? "Human gate · Reservations manager" : "Applied by the AI after consent"}</h3>
        <p>
          {quote.staffReason ??
            `Read back: "${quote.title.replace(/^./, (c) => c.toLowerCase())} comes to ${money(quote.difference, booking.currency)}. Would you like to go ahead?" A spoken yes or a WhatsApp button is recorded, then a new booking version and voucher go out (BR-BK-068, 070).`}
        </p>
      </div>
    </section>
  );
}

function cancelMoments(booking: Booking): { id: string; label: string; asOf: string; noShow?: boolean }[] {
  const now = { id: "now", label: `Now · ${fmtDate(DESK_NOW, true)}`, asOf: DESK_NOW };
  if (booking.stay) {
    const freeUntil = stayFreeUntil(booking);
    if (!freeUntil) {
      return [now];
    }
    return [
      now,
      { id: "before", label: `${fmtDate(freeUntil)}, ${fromMs(toMs(freeUntil) - 60000).slice(11)}`, asOf: fromMs(toMs(freeUntil) - 60000) },
      { id: "at", label: `${fmtDate(freeUntil, true)}`, asOf: freeUntil },
      { id: "after", label: `${fmtDate(addDays(freeUntil, 1))}`, asOf: addDays(freeUntil, 1, "10:00") },
      { id: "noshow", label: "No-show", asOf: addDays(booking.start, 1, "06:00"), noShow: true },
    ];
  }
  const departure = booking.pkg?.departure ?? booking.start;
  return [now, 45, 20, 10].map((m) =>
    typeof m === "number" ? { id: `d${m}`, label: `${m} days before`, asOf: addDays(departure, -m, "10:00") } : m,
  );
}

function CancelTool({ booking, disabled }: { booking: Booking; disabled: boolean }) {
  const moments = useMemo(() => cancelMoments(booking), [booking]);
  const [momentId, setMomentId] = useState(moments[0].id);
  const [takeVoucher, setTakeVoucher] = useState(false);
  if (disabled) {
    return <p className="bk-empty">{booking.state === "cancelled" ? "Already cancelled. The penalty and refund are on the payments and versions." : "Nothing to cancel: the hold ended without payment."}</p>;
  }
  const moment = moments.find((m) => m.id === momentId) ?? moments[0];
  const quote = cancelQuote(booking, moment.asOf, moment.noShow);
  const unpaid = quote.paid === 0;

  return (
    <section className="case-block bk-tool">
      <div className="bk-options" role="group" aria-label="Cancel as of">
        {moments.map((m) => (
          <button key={m.id} type="button" className={m.id === momentId ? "chip active" : "chip"} aria-pressed={m.id === momentId} onClick={() => setMomentId(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      <table className="bk-money">
        <thead>
          <tr>
            <th>Item</th>
            <th>Tier</th>
            <th>Penalty</th>
          </tr>
        </thead>
        <tbody>
          {quote.lines.map((line) => (
            <tr key={line.item}>
              <td>{line.item}</td>
              <td>{line.tier}</td>
              <td>{money(line.penalty, booking.currency)}</td>
            </tr>
          ))}
          <tr className="bk-total">
            <td colSpan={2}>Penalty charged</td>
            <td>{money(quote.penalty, booking.currency)}</td>
          </tr>
          <tr>
            <td colSpan={2}>Paid so far</td>
            <td>{money(quote.paid, booking.currency)}</td>
          </tr>
          <tr className="bk-total">
            <td colSpan={2}>{takeVoucher ? `Credit voucher (110%, valid 12 months)` : "Refund to the original payment method"}</td>
            <td>{money(takeVoucher ? quote.voucher : quote.refund, booking.currency)}</td>
          </tr>
        </tbody>
      </table>
      <p className="bk-foot">{quote.summary}</p>
      {quote.owed > 0 ? (
        <p className="bk-foot">
          Everything paid is retained, and {money(quote.owed, booking.currency)} of the penalty is still owed under the policy. The guest hears this before agreeing; collecting it goes to staff.
        </p>
      ) : null}
      {!unpaid && quote.refund > 0 ? (
        <label className="bk-check">
          <input type="checkbox" checked={takeVoucher} onChange={(event) => setTakeVoucher(event.target.checked)} />
          Guest prefers a credit voucher of {money(quote.voucher, booking.currency)} (BR-BK-086)
        </label>
      ) : null}
      <div className={`case-block gate${booking.stay?.policy.kind === "nonref" ? " active" : ""}`}>
        <h3>{booking.stay?.policy.kind === "nonref" ? "Human gate · goodwill exceptions" : "Read back before cancelling"}</h3>
        <p>
          {booking.stay?.policy.kind === "nonref"
            ? "The AI states the policy. A goodwill exception or waiver is decided by staff (BR-BK-091)."
            : `"If you cancel now, the charge is ${money(quote.penalty, booking.currency)}, and you'll get ${money(quote.refund, booking.currency)} back${quote.refund > 0 ? `, or a voucher for ${money(quote.voucher, booking.currency)}` : ""}. Shall I cancel?" The quote holds for 15 minutes; a cancellation number is issued (BR-BK-090).`}
        </p>
      </div>
      <p className="bk-foot">Rules: {quote.rules.join(", ")}</p>
    </section>
  );
}

function MessagesTool({ booking }: { booking: Booking }) {
  const events = commsPlan(booking);
  return (
    <section className="case-block bk-tool">
      <ol className="bk-timeline">
        {events.map((event, index) => (
          <li key={`${event.id}-${index}`} className={event.status}>
            <i aria-hidden="true" />
            <span>
              <strong>
                {event.id} · {event.name}
              </strong>
              <small>
                {fmtDate(event.at, true)} · {event.channel}
                {event.note ? ` · ${event.note}` : ""}
              </small>
            </span>
            <em>{event.status === "sent" ? "Sent" : event.status === "scheduled" ? "Scheduled" : event.status === "skipped" ? "Skipped" : "Stopped"}</em>
          </li>
        ))}
      </ol>
      <p className="bk-foot">Every message is tied to a booking date, sent in the guest's language and local time, outside quiet hours (21:00–08:00), and logged with its template version (BR-BK-101, 108).</p>
    </section>
  );
}

function HistoryTool({ booking }: { booking: Booking }) {
  if (booking.versions.length === 0) {
    return <p className="bk-empty">No booking yet: a hold becomes version 1 once payment is received.</p>;
  }
  return (
    <section className="case-block bk-tool">
      <ul className="bk-payments">
        {booking.versions.map((version) => (
          <li key={version.version} className="paid">
            <span>
              <strong>
                v{version.version} · {version.change}
              </strong>
              <small>
                {fmtDate(version.at, true)} · {version.actor} · {version.channel}
              </small>
            </span>
            <em>{version.difference === 0 ? "—" : money(version.difference, booking.currency)}</em>
          </li>
        ))}
      </ul>
      <p className="bk-foot">Each change keeps the previous version and the price difference, so the booking can always be explained (BR-BK-034, 070).</p>
    </section>
  );
}
