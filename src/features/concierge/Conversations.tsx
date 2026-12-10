"use client";

import { useState } from "react";
import { CONVERSATIONS, kbAnswer, PLAYGROUND_PRESETS } from "../../data/concierge-desk";
import { addMin, CG_RULES, DESK_NOW, fmtAt, understand, type GuestContext } from "../../data/concierge-engine";

/** Understand a message the way the concierge does, and read back real conversations with their dispositions. */
export function Conversations() {
  const [text, setText] = useState(PLAYGROUND_PRESETS[0].text);
  const [vip, setVip] = useState(false);
  const [verified, setVerified] = useState(true);
  const [chased, setChased] = useState(false);
  const [open, setOpen] = useState(CONVERSATIONS[0].id);

  const ctx: GuestContext = { vip, verified, chasedBefore: chased, stage: "S" };
  const result = understand(text, ctx, DESK_NOW, kbAnswer);
  const conv = CONVERSATIONS.find((c) => c.id === open) ?? CONVERSATIONS[0];

  return (
    <div className="stack">
      <section className="case-file" aria-label="Try a message">
        <header className="case-file-head">
          <div>
            <p className="kicker accent">The pipeline on one message</p>
            <h2>Try a guest message</h2>
          </div>
          <span className={result.emergency ? "status-pill critical" : result.confidence < CG_RULES.minConfidence ? "status-pill warn" : "status-pill ok"}>
            Confidence {result.confidence.toFixed(2)}
          </span>
        </header>
        <div className="bk-options" role="group" aria-label="Examples">
          {PLAYGROUND_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className={text === p.text ? "chip active" : "chip"}
              aria-pressed={text === p.text}
              onClick={() => {
                setText(p.text);
                setVip(Boolean(p.vip));
                setVerified(p.verified ?? true);
                setChased(Boolean(p.chased));
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <label className="bk-check" style={{ display: "block" }}>
          <span className="bk-stage">Guest says</span>
          <textarea value={text} onChange={(event) => setText(event.target.value)} rows={2} style={{ width: "100%", marginTop: "0.25rem", padding: "0.55rem 0.7rem", borderRadius: "0.55rem", border: "1px solid var(--line)", font: "inherit", background: "var(--bg)" }} />
        </label>
        <div className="bk-options">
          <label className="bk-check">
            <input type="checkbox" checked={verified} onChange={(event) => setVerified(event.target.checked)} /> Identified in-house guest
          </label>
          <label className="bk-check">
            <input type="checkbox" checked={vip} onChange={(event) => setVip(event.target.checked)} /> VIP
          </label>
          <label className="bk-check">
            <input type="checkbox" checked={chased} onChange={(event) => setChased(event.target.checked)} /> Guest has chased this before
          </label>
        </div>

        <section className="case-block">
          <h3>
            {result.emergency ? "Emergency workflow" : `${result.hits.length} intent${result.hits.length === 1 ? "" : "s"} found`} · sentiment {result.sentiment.toFixed(2)}
          </h3>
          <table className="bk-money">
            <thead>
              <tr>
                <th>Intent</th>
                <th>What happens</th>
                <th>Due</th>
              </tr>
            </thead>
            <tbody>
              {result.hits.map((h) => (
                <tr key={h.intent.id}>
                  <td>
                    <strong>{h.intent.id}</strong>
                    <br />
                    {h.intent.name}
                    <small className="bk-crit neutral">
                      {h.intent.fulfilment} · {h.priority}
                    </small>
                  </td>
                  <td>
                    {h.outcome}
                    {h.notes.map((n) => (
                      <small key={n} className="bk-crit neutral" style={{ display: "block" }}>
                        {n}
                      </small>
                    ))}
                  </td>
                  <td>{h.ackAt && h.resolveAt ? `Ack ${fmtAt(h.ackAt)} · Done ${fmtAt(h.resolveAt)}` : h.ackAt && result.emergency ? "Now" : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {result.escalation ? (
            <p className="bk-banner critical" style={{ marginTop: "0.5rem" }}>
              <strong>{result.escalation.level}</strong> · {result.escalation.reason}
            </p>
          ) : null}
        </section>

        <section className="case-block gate active">
          <h3>One combined reply to the guest · {result.disposition}</h3>
          <p>{result.reply}</p>
          {result.guardrails.length > 0 ? (
            <ul className="bk-components" style={{ marginTop: "0.5rem" }}>
              {result.guardrails.map((g) => (
                <li key={g}>
                  <span>{g}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="bk-foot">Understood by the AI agent; every action is done by systems under the rules: the AI never improvises a refund, a promise faster than the SLA, or a fact outside the knowledge base (BR-CG-055 to 059). A request raised now at {fmtAt(DESK_NOW)} would be timed from {fmtAt(addMin(DESK_NOW, 0))}.</p>
        </section>
      </section>

      <section className="bk-desk">
        <section className="bk-list" aria-label="Conversations">
          <ul className="bk-rows">
            {CONVERSATIONS.map((c) => (
              <li key={c.id}>
                <button type="button" className={c.id === conv.id ? "bk-row active" : "bk-row"} aria-pressed={c.id === conv.id} onClick={() => setOpen(c.id)}>
                  <span className="bk-row-top">
                    <strong>{c.guest}</strong>
                    <span className={c.disposition === "COMPLAINT_ESCALATED" || c.disposition === "EMERGENCY" ? "status-pill critical" : c.disposition === "VERIFICATION_FAILED" ? "status-pill warn" : "status-pill ok"}>{c.disposition}</span>
                  </span>
                  <span className="bk-row-title">{c.channel}</span>
                  <span className="bk-row-meta">{c.summary}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <aside className="case-file bk-file" aria-label="Transcript">
          <header className="case-file-head">
            <div>
              <p className="kicker accent">{conv.id}</p>
              <h2>{conv.guest}</h2>
            </div>
            <span className="status-pill">{conv.channel}</span>
          </header>
          <ol className="bk-script">
            {conv.turns.map((t, i) => (
              <li key={i}>
                <span className="bk-stage">{t.who === "ai" ? "AI concierge" : t.who === "guest" ? "Guest" : t.who === "staff" ? "Staff" : "System"}</span>
                <p className={t.who === "guest" ? "guest" : "agent"}>{t.who === "guest" ? `“${t.text}”` : t.text}</p>
                {t.note ? <small>{t.note}</small> : null}
              </li>
            ))}
          </ol>
          <p className="bk-foot">
            Intents handled: {conv.intents.length > 0 ? conv.intents.join(", ") : "none"} · Disposition {conv.disposition}
          </p>
        </aside>
      </section>
    </div>
  );
}
