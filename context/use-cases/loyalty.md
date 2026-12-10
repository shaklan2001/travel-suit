# Loyalty & Re-engagement

Route: `/loyalty` (group Care). Source: Travel & Hospitality Suite BRD, Loyalty & Re-engagement.

## Screens

| Tab | Route | BRD screen |
|---|---|---|
| Overview | `/loyalty` | KPIs, brief, alerts, agents, workflows |
| Guest 360 | `/loyalty/queue` | W-LR-01: profile, segments, lots, triggers, ledger, gates; what-if toggles |
| Triggers and contact policy | `/loyalty/triggers` | W-LR-03 and W-LR-06, with AC boundary tester |
| Programme and member service | `/loyalty/programme` | W-LR-04 and W-LR-05, earn/redeem calculators, claims, merges, rules |
| Segments and performance | `/loyalty/performance` | W-LR-02 and W-LR-07, holdout |

## Code

- `src/data/loyalty-engine.ts`: `LR_RULES`, tiers, triggers ET-01…15, lifecycle, RFM, earn/burn/expire, tier soft landing, quote recovery, win-back, `evaluateTriggers`, `earnPayload`.
- `src/data/loyalty-desk.ts`: 11 guest profiles, member-service queue, merge queue, segments, KPIs, holdout.
- `src/features/loyalty/`: Guest360, TriggersPolicy, ProgrammeService, SegmentsPerformance.

## Sample guests

- MBR-0041201 Rohit Sharma (GBX7K2QM): Dec 2024 / Dec 2025 Goa family; expected window Jun 2027; ET-11 seasonal due.
- MBR-0041872 Kavya Rao (GBA3N7RS): Gold; posts 2,962 points (room 33,500 + spa 6,000); birthday ET-07 due; Upsell message this week.
- MBR-0039011 Vikram Malhotra: Platinum with 3 nights → soft landing to Gold on 1 January.
- MBR-0042509 Sneha Iyer: 5,000 points expire in 7 days → WhatsApp + CALL-LR2; ET-08 same day suppressed by priority.
- MBR-0042510 Farhan Qureshi: 4,999 expiring → WhatsApp only.
- MBR-0038120 Anil Deshpande (GBK4C8AD / REQ-4830): recovery needed; marketing suppressed.
- MBR-0027740 Meera Krishnan: lapsed Top-value; win-back cycle 1; cap INR 6,000 on INR 40,000.
- PRO-900441 Aditi Sengupta: abandoned quote INR 52,000 → ET-01 today; CALL-LR1 at D + 2.
- MBR-0040888 Nikhil Bansal: STOP on marketing; ET-03 points-posted still goes.
- MBR-0043001 / MBR-0043002 Priya and Rahul Nambiar: shared email in the merge queue.

Calculator defaults sit on the AC values: Gold earn 33,500 + 6,000 → 2,962; redeem 4,200 on 18,000; lots Jan/Mar 2025 evaluated Feb 2027; quote 8,300; expiring 5,000; drop 10%; nights short 3 with 3 months left; adjustment 2,500; retro 30 days.

The performance figures, overview KPIs and segment counts are placeholders.
