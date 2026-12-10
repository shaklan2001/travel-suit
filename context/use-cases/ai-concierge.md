# AI Concierge

Route `/concierge`. Source: Travel & Hospitality Suite BRD, AI Concierge. Menu group: Care.

## Screens

| Tab | Route | What it shows |
|---|---|---|
| Overview | `/concierge` | KPIs, morning brief, requests by status, alerts, todos |
| Live operations | `/concierge/queue` | Open requests with SLA clocks, escalation level and ladder, staff notification ladder, and event history |
| Conversations | `/concierge/conversations` | "Try a guest message" (intents, priority, SLA, escalation, one combined reply) and six sample transcripts with dispositions |
| Intent library | `/concierge/intents` | 57 intents with slots, fulfilment, owner, SLA, priority; filter and search |
| Knowledge base | `/concierge/knowledge` | Entries with owner and review date, a temporary notice overriding an answer, stale entries |
| Routing and escalation | `/concierge/routing` | Ladder L0–L4, departments and who is on duty, assignment examples, late checkout decisions, about 50 BR-CG rules |

## Engine

`src/data/concierge-engine.ts` is pure.

- `understand` finds every intent in one message, checks emergency words first, scores sentiment, applies the VIP, chased and complaint rules, and builds one combined reply. It never promises a refund and withholds sensitive answers until the guest is identified.
- `clockOf` and `escalationOf` compute the acknowledge and resolve clocks and the level for a request: reassignments, a resolve miss (L2, then L3 past +50%), chasing, negative sentiment, reopen, a VIP miss, and a stranded package traveller.
- `assign` picks staff by zone, then load, then skill. `lateCheckout` decides granted, offered, or sent to the front office.

## Demo values

Property: Sea Breeze Resort, Goa. Clock: 8 Oct 2026, 10:00. Requests (`src/data/concierge-desk.ts`): REQ-4830 AC fault (L3), REQ-4846 towels (on track), REQ-4839 iron chased three times (L2), REQ-4833 complaint from a VIP (done), REQ-4842 water leak (P1), REQ-4844 in-room dining waiting for payment, REQ-4838 late checkout offered at a charge, REQ-4849 package driver missing (L3), REQ-4850 spa booking scheduled for opening.

Agents (`cg-` ids): AI Concierge voice, AI Concierge WhatsApp, Intent Reader, Request Router, SLA Monitor, Recovery Agent, Safety Agent, Concierge Booking. Human gates: department staff, department supervisor, duty manager, operations lead.

Workflows: `wf-concierge-request`, `wf-concierge-escalation`, `wf-concierge-emergency`.
