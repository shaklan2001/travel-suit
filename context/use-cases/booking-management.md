# Booking Management · stays and packages

Route `/booking`. Source: Travel & Hospitality Suite BRD, Booking Management (journey A: inbound booking on voice, WhatsApp and the console; journey B: concierge outreach after a ticket is booked in the core system).

## Screens

| Tab | Route | What it shows |
|---|---|---|
| Overview | `/booking` | KPIs, morning brief, bookings by state, alerts, todos |
| Booking desk | `/booking/queue` | Booking list (needs action, confirmed, closed). The booking file shows facts, the stored price, components, payments, and four tools: price a change, price a cancellation, messages (G-01 to G-18), and versions |
| Concierge outreach | `/booking/outreach` | Core-system triggers, eligibility checks (BR-BK-110 to 116), channel decision, call script by stage, dispositions, extracted details, and the BK-C12 webhook payload |
| Booking rules | `/booking/rules` | About 40 BR-BK rules in seven sections, with parameter, value, scope and mode |

## Engine

`src/data/booking-engine.ts` is a pure rules engine. Every number on screen comes from it. Rule values live in `RULES`. The desk clock is `DESK_NOW = 2026-10-08T10:00`, matching the suite's as-of date.

BRD worked examples it reproduces:

- Sea Breeze Goa, 3 nights, 2 adults + 1 child (8): total INR 39,530; deposit 30% = 11,859; balance 27,671. Free cancellation until 17 Oct 14:00; from 14:00, first night incl. tax = 12,390. Adding a night costs 14,750 (new total 54,280).
- Dubai package, EUR 2,400: the deposit is raised to the flights' cost (EUR 900). Cancelling now: 10% tier (240) vs supplier penalties (900), so 900 applies. Moving the trip a day costs EUR 200.

## Demo values

Bookings (`src/data/booking-desk.ts`): GBR7V2PA (balance overdue, auto-cancels today), GBP8L3VD (safari on request), GBX7K2QM (Goa example), GBQ4M7XT (Abu Dhabi tour from the concierge call, payment pending), GBM2R9KC (held), GBT6W4HN (non-refundable), GBW4T8LM (in stay), GBN3D8YU (cancelled, CX-31842), GBK9E2ZA (expired). Group enquiry EQ-1184 (12 rooms, above the 9-room threshold).

Outreach triggers: Rohit Mehra (voice, payment link shared), Meera Nair (reviewing), Kabir Shah (do-not-call, WhatsApp), Arjun Raman (Tamil not on voice, WhatsApp queued), Farah Ali (under 48 h, not eligible), and a duplicate of Rohit's trigger. Concierge persona: Isha.

Agents (`bk-` ids): Booking Agent, WhatsApp Booking, Travel Concierge, Availability Search, Price & Policy Engine, Payment Link, Supplier Confirm, Change & Cancel Desk, Booking Messenger, Call Summariser. Human gates: reservations manager, call-centre agent, package operations, finance.

Workflows: `wf-booking-inbound`, `wf-booking-balance`, `wf-booking-concierge`.
