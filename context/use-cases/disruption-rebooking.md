# Disruption & Rebooking

Route: `/disruption` (group Care). Source: Travel & Hospitality Suite BRD, Disruption & Rebooking.

## Screens

| Tab | Route | BRD screen |
|---|---|---|
| Overview | `/disruption` | KPIs, brief, alerts, agents, workflows |
| Cases | `/disruption/queue` | W-DR-03 Case workspace |
| Disruption board | `/disruption/events` | W-DR-01/02 Board and event detail, mass-mode waves, confirm or dismiss |
| Refunds and care | `/disruption/refunds` | W-DR-05/06 Refund calculator (8.3) and duty-of-care tracker |
| Scenarios and rules | `/disruption/rules` | W-DR-07 Threshold tester, severity, DS-01..16, BR-DR rules |

## Code

- `src/data/disruption-engine.ts`: rules (BR-DR defaults), scenario catalogue, retime class, severity, cost cap, refunds, care caps.
- `src/data/disruption-desk.ts`: sample package, 6 events, 9 cases.
- `src/features/disruption/`: CaseWorkspace, DisruptionBoard, RefundsCare, DisruptionRules.

## Sample values (suite clock 8 Oct 2026, 10:00)

Events:
- `evt_01JF7C` DS-05 Goa airport closed, 612 bookings, mass mode, waiver, 4 waves.
- `evt_01JF2A` DS-01 XX123 Delhi → Dubai cancelled, 14 bookings (merged with a supplier email).
- `evt_01JF5H` DS-06 Sea Breeze oversold by 2 rooms.
- `evt_01JF6K` DS-01 XX208 return flight tonight cancelled, 3 stranded travellers.
- `evt_01JF4B` DS-02 XX331 retimed (45 min minor; 4 h day change significant).
- `evt_01JF8P` DS-11 supplier email "probably cancelled", pending confirmation.

Cases:
- DC-2201: options A/B/C; B +13.4% within the 30% cap; A refunds one night EUR 279.07.
- DC-2203: wheelchair user, human contact (BR-DR-076).
- DC-2207: VIP, option B +45% above the cap, waits for approval (EX-DR-005).
- DC-2310: stranded, hotel EUR 140 under the EUR 150 cap, meals EUR 80.
- DC-2311: self-booked hotel EUR 180, EUR 150 paid, EUR 30 needs approval (EX-DR-011).
- DC-2401: hotel walk, 5-star 3 km away, no cap.
- DC-2502: 45-min retime, auto-resolved.
- DC-2503: day-change retime, options sent.
- DC-2601: in destination during the airport closure.

Refund calculator (EUR 2,400 package, margin share 11.628%): whole package 2,400 or voucher 2,640; one night 279.07; pool closed 2 days 27.91; activity 167.44 with a supplier claim of 150.

Thresholds tester defaults sit on the AC boundaries: retime 61 min, 23 h to start, delay 301 min, 51 bookings, +31%.

The KPIs, weekly counts and stage counts on the overview are placeholders.
