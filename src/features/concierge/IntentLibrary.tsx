"use client";

import { useState } from "react";
import { CG_RULES, INTENTS } from "../../data/concierge-engine";

const CATEGORIES = ["All", ...Array.from(new Set(INTENTS.map((i) => i.category)))];

/** The catalogue the concierge works from: configuration, not code. */
export function IntentLibrary() {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const listed = INTENTS.filter((i) => (category === "All" || i.category === category) && (query === "" || `${i.id} ${i.name} ${i.example}`.toLowerCase().includes(query.toLowerCase())));
  return (
    <div className="stack">
      <p className="lede bk-lede">
        {INTENTS.length} intents. Each has slots, a fulfilment type, an owner, and an SLA in minutes (acknowledge / resolve). A new or changed intent needs an owner, slots, fulfilment, an SLA, at least {CG_RULES.minTestPhrases} test phrases, and approval before it goes live (BR-CG-063).
      </p>
      <div className="bk-options" role="group" aria-label="Category">
        {CATEGORIES.map((c) => (
          <button key={c} type="button" className={c === category ? "chip active" : "chip"} aria-pressed={c === category} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search intents"
        aria-label="Search intents"
        style={{ maxWidth: "22rem", padding: "0.45rem 0.7rem", borderRadius: "0.55rem", border: "1px solid var(--line)", font: "inherit", background: "var(--bg-raised)" }}
      />
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Intent</th>
              <th>Example</th>
              <th>Slots</th>
              <th>Fulfilment</th>
              <th>Owner</th>
              <th>SLA ack / res</th>
              <th>Priority</th>
            </tr>
          </thead>
          <tbody>
            {listed.map((i) => (
              <tr key={i.id}>
                <td className="case-cell">{i.id}</td>
                <td>{i.name}</td>
                <td>“{i.example}”</td>
                <td>{i.slots}</td>
                <td>
                  <span className={i.fulfilment === "EMERGENCY" ? "status-pill critical" : i.fulfilment === "REQUEST" ? "status-pill warn" : i.fulfilment === "ANSWER" ? "status-pill ok" : "status-pill"}>{i.fulfilment}</span>
                </td>
                <td>{i.owner}</td>
                <td>{i.fulfilment === "EMERGENCY" ? "Immediate" : i.ack !== null || i.res !== null ? `${i.ack ?? "–"} / ${i.res ?? "–"} min` : "–"}</td>
                <td>{i.priority}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
