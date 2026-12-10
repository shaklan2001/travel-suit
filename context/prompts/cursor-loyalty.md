# Cursor prompt: Loyalty & Re-engagement (end to end)

Paste everything below the line into Cursor (Agent mode).

---

Build the **Loyalty & Re-engagement** process module for the Vibrium Travel Suite in this repo, end to end, and verify it.

**Step 0: read the method.** Open `context/prompts/cursor-process-module.md` and follow every section of it: read-first list, product rules, files, wiring, documentation and verification. These inputs apply:

- BRD text: `context/brd/loyalty-reengagement.txt`. Read all of it before writing code.
- Module id: `loyalty` (route `/loyalty`)
- Prefix: `lr` (engine `LR_RULES`, agent ids `lr-…`, workflows `wf-loyalty-…`)
- Group: `Care`. `menuLabel`: "Loyalty". `name`: "Loyalty & Re-engagement". `workspaceLabel`: "Guest 360".
- Extra tabs: `triggers` ("Triggers and contact policy"), `programme` ("Programme and member service"), `performance` ("Segments and performance").

The rest of this prompt is what is specific to this module.

## 1. Engine: `src/data/loyalty-engine.ts`

`LR_RULES` holds every BRD default:

- lifecycle thresholds (repeat 2 stays in 24 months; loyal 4 in 24 months or Gold+; lapsed 18 months; churned 36 months);
- at-risk factor 1.5, minimum gap 3 months, single-stay gap 12 months;
- value bands: Top ≥ 13, High 10–12, Medium 7–9, Low ≤ 6;
- earn rates per 100: room 5, extras 5, packages 3;
- tier bonus: Silver 25%, Gold 50%, Platinum 100%;
- tier thresholds: Silver 5 nights or 2 stays, Gold 20 nights, Platinum 50 nights;
- retro-credit 30 days; burn minimum 1,000 points; burn cap 50%; points expiry 24 months; soft landing on;
- referral 1,000 points each, cap 10 a year; adjustment approval above 2,500;
- quote recovery minimum USD 100 (INR 8,300); quote recovery call minimum USD 500 (INR 41,500);
- tier-close nudge: 3 nights with 2 months left; expiry call at 5,000 points; price drop 10%;
- win-back cap: Top 15%, High 10%, others 5%; win-back cycles 2;
- contact budget: 4 marketing messages per 30 days, 1 marketing call per 90 days, 3 service messages per 7 days; marketing calls weekdays 10:00–19:00;
- holdout 5%.

Catalogues:

- `TIERS`, with the benefits from section 6.1.
- `TRIGGERS` ET-01…ET-15, each with `{ id, name, appliesTo, fires, channel, action, type: "service" | "marketing", template }`.
- The priority order from BR-LR-025: service ET-06, ET-13, ET-03, ET-04, ET-14, ET-15, ET-12, then marketing ET-01, ET-09, ET-10, ET-05, ET-07, ET-08, ET-11, ET-02.
- The WhatsApp template bodies from section 10.1, and the call scripts CALL-LR1…LR4 with their steps.
- The dispositions from section 10.3.

Pure functions, each returning the value plus a `why` string and the rule id:

- `lifecycleOf(profile, at)`: Prospect, First-time, Repeat, Loyal, At risk, Lapsed or Churned, with the Recovery-needed overlay.
  - "Repeat" needs 2 stays within 24 months of each other (AC-LR-001).
  - At risk = no booking within 1.5 × the median gap.
- `expectedReturn(profile)`: the window opening date.
- `rfm(profile, base)` and `valueBand(r, f, m)`. 5+4+4 = 13 is Top; 4+4+4 = 12 is High.
- `travellerType(profile)`.
- `earnPoints(lines, tier)`: rounds down each part, matching the BRD's 1,675 + 300 + 987 = 2,962. No points on taxes, third-party, complimentary or refunded amounts.
- `reversePoints(refundAmount, tier)`: reversing INR 10,000 = 500 base + the tier-bonus share. If the balance would go below zero, it stays at 0 and the next earnings are reduced.
- `redeemQuote(balance, bookingTotal)`: below 1,000 points, not offered. Capped at 50%. 4,200 points on INR 18,000 gives INR 4,200 off and INR 13,800 by link; 12,000 points on INR 18,000 uses 9,000.
- `expireLots(lots, at)`: oldest first, 24 months, and earning does not reset older lots. Lots of 1,000 from Jan 2025 and 500 from Mar 2025, evaluated in Feb 2027: 1,000 expire, 500 remain.
- `tierEvaluation(member, at)`: upgrade at once on qualifying. On 1 January, renewal or a soft landing of one tier down only (Platinum with 3 nights → Gold; Gold with 4 nights → Silver).
- `retroCredit(stayEnd, joinedAt)`: 30 days is credited, 31 is not.
- `referralCheck(referrer, friend)`: blocked when the phone, email or payment card is shared; annual cap.
- `adjustmentNeedsApproval(points)`: 2,500 is applied; 2,501 needs a supervisor.
- `evaluateTriggers(profile, at, ledger)`: every trigger that fires, then the suppression and budget filters in this order:
  1. module switches (BR-LR-000);
  2. recovery flag, open disruption or open in-stay complaint (BR-LR-090);
  3. consent per channel and do-not-call (091);
  4. in a current stay (097);
  5. holdout (096);
  6. the shared 30-day marketing budget across Upsell and Loyalty (092; the 4th goes, the 5th doesn't);
  7. 1 marketing call per 90 days (a call 40 days ago blocks);
  8. the service cap of 3 per 7 days (the 4th is deferred);
  9. same-day priority, where only the highest goes (ET-06 beats ET-08);
  10. STOP removes marketing only; service still goes.

  Return `{ sent: [...], suppressed: [{ trigger, code, rule, reason }] }`.
- `quoteRecovery(quote, at)`: quotes below the minimum are not sent (99 vs 100 USD equivalent). Once per quote; never a third contact. The call happens only when the value is at or above the call minimum and call consent is given.
- `tierClose(member, at)`: 3 nights short with 3 months left sends; 4 nights short does not.
- `priceDrop(watched, current)`: a 9.9% drop sends nothing; 10% sends ET-12.
- `winbackOffer(profile, expectedValue)`: Top band, INR 40,000 expected → up to INR 6,000. After 2 cycles without a booking, the guest is churned, with at most one marketing message a year.

Export the API example from section 11.2 as `earnPayload(...)`, so the Guest 360 screen can show the LR-C3 JSON for a posting.

## 2. Sample data: `src/data/loyalty-desk.ts`

8–10 guest profiles on the suite clock (8 Oct 2026, 10:00), reusing the shared world. Each profile carries stays, spend lines, a points lot ledger, consents per channel, a contact ledger (include Upsell messages), preferences, flags and a `note`.

1. **Rohit Sharma (GBX7K2QM family)**
   - Stays in Dec 2024 and Dec 2025; the Oct 2026 stay is upcoming.
   - Median gap 12 months, so the expected window opens Jun 2027.
   - ET-11 seasonal December message due 8 weeks before the season.
   - Silver member.
2. **Kavya Rao (GBA3N7RS)**
   - Gold. The BRD earning example posts 2,962 points: room INR 33,500 + spa INR 6,000.
   - Birthday trigger ET-07 is due today, and an Upsell message went out this week; show the shared budget deciding.
3. **A Platinum member with 3 nights this year**: the 1 January soft landing to Gold.
4. **A member with 5,000 points expiring in 7 days**: ET-06 WhatsApp + CALL-LR2. ET-08 fires the same day and is suppressed by priority.
5. **A member with 4,999 expiring**: WhatsApp only.
6. **Anil Deshpande (REQ-4830, room 305)**: recovery needed. A win-back or marketing message would be due, but is suppressed. ET-15 goes 7 days after a satisfied resolution.
7. **A lapsed Top-value guest**: last stay Feb 2025; win-back cycle 1; offer capped at 15% of INR 40,000.
8. **An abandoned quote of INR 52,000 from yesterday**: ET-01 today at 11:00; CALL-LR1 at D + 2 because it is above the call minimum.
9. **A guest who replied STOP**: marketing gone, while ET-03 points-posted still goes.
10. **Two profiles sharing an email**: they sit in the merge queue and are never auto-merged.

Also add:

- member-service items: a missing-points claim (SLA 3 business days), a 3,000-point goodwill adjustment waiting for approval, a self-referral blocked by a shared card, and a closure request with 8,000 points and a forfeiture warning;
- segment counts and month-to-month lifecycle flows;
- KPI values for section 14;
- trigger results with a 5% holdout comparison.

## 3. Screens: `src/features/loyalty/`

- **`Guest360.tsx`**, the workspace (W-LR-01). The guest list is on the left. The file panel shows:
  - profile facts and segments (lifecycle with its why, R/F/M scores, value band, traveller type, recovery flag);
  - tier, with progress to the next tier;
  - the points lots table with expiry dates;
  - the triggers evaluated *at this moment*, sent or suppressed, with code, reason and rule;
  - the contact ledger, with the shared budget counters for messages per 30 days, calls per 90 days and service per 7 days;
  - the next message's template filled in;
  - a human gate where one applies.

  What-if chips re-run `evaluateTriggers` live: complaint opened, replied STOP, Upsell sent 2 messages this month, marketing call 40 days ago, in a current stay, loyalty programme switched off.
- **`TriggersPolicy.tsx`** (W-LR-03 + W-LR-06):
  - every trigger with on/off, type, timing, channel and template, plus holdout results;
  - the contact policy tables;
  - a "Try the thresholds" table on the AC boundaries: quote USD 99/100, expiring points 4,999/5,000, price drop 9.9/10%, nights short 3 with 3 months left vs 4, budget 4th/5th, adjustment 2,500/2,501, retro 30/31 days.
- **`ProgrammeService.tsx`** (W-LR-04 + W-LR-05):
  - the tier table;
  - an earning calculator (tier, room, extras, package, tax) that defaults to the BRD example and outputs 2,962;
  - a redemption calculator (balance, booking total) that defaults to 4,200 on 18,000;
  - a lot-expiry example;
  - the member-service queue, with an Approve button for adjustments above 2,500 and a Merge button that needs confirmation;
  - the full BR-LR rule table.
- **`SegmentsPerformance.tsx`** (W-LR-02 + W-LR-07): lifecycle stage sizes and flows, value bands, traveller types, the section 14 KPIs, and trigger performance against the holdout.

## 4. Module entry, agents and workflows

- **Agents (8):**
  - `lr-voice`: Loyalty desk · voice (CALL-LR1…4)
  - `lr-chat`: Loyalty desk · WhatsApp
  - `lr-segment`: Segment Builder
  - `lr-trigger`: Trigger Engine
  - `lr-points`: Points Ledger
  - `lr-tier`: Tier Manager
  - `lr-contact`: Contact Budget Guard
  - `lr-service`: Member Service
- **Workflows:**
  - `wf-loyalty-quote-recovery`: quote expired → WhatsApp next day 11:00 → wait 48 h → condition high value + call consent → AI call → human for holds.
  - `wf-loyalty-points`: folio closed → post points → tier check → WhatsApp ET-03/ET-04 → AI call for Gold+.
  - `wf-loyalty-winback`: at risk or lapsed → personal offer → WhatsApp → wait 5 days → AI call for High and Top → guest relations if a bad experience comes up.
- **Human gates:** supervisor approval for adjustments over 2,500; staff confirm merges; guest relations take RECOVERY_NEEDED; disruption-manager-style approval for win-back above the value cap.
- **`brief`** names real profiles from the desk file.
- **`alerts`:** points liability rising, a recovery-flagged guest due for win-back that was suppressed, and the merge queue.

## 5. Acceptance values the verification script must print and match

| AC | Expected |
|---|---|
| AC-LR-001 | Repeat / not Repeat |
| AC-LR-003 | 22 Jun 2027 not at risk / 23 Jun 2027 at risk |
| AC-LR-004 | 30 Jun 2026 at risk / 1 Jul 2026 lapsed |
| AC-LR-006 | 13 Top / 12 High |
| AC-LR-007 | 99 not sent / 100 sent once |
| AC-LR-008 | 3 nights short with 3 months left: sent / 4 nights short: not sent |
| AC-LR-009 | 4,999 WhatsApp only / 5,000 WhatsApp + CALL-LR2 |
| AC-LR-010 | 9.9% no alert / 10% ET-12 |
| AC-LR-011 | ET-06 only |
| AC-LR-013 | 30 days credited / 31 not credited |
| AC-LR-014 | 2,962 |
| AC-LR-016 | INR 10,000 refund reverses 500 base + bonus share |
| AC-LR-017 | 999 not offered / 1,000 offered |
| AC-LR-018 | 9,000 points + INR 9,000 link |
| AC-LR-020 | 4,200 points back with original expiry dates |
| AC-LR-021 | 1,000 expire / 500 remain |
| AC-LR-022 | Gold |
| AC-LR-025 | 2,500 applied / 2,501 needs supervisor |
| AC-LR-026 | 4th sent / 5th not sent |
| AC-LR-027 | not placed |
| AC-LR-028 | deferred |
| AC-LR-029 | ET-06 still sent |
| AC-LR-031 | INR 6,000 |
| AC-LR-032 | churned |
| AC-LR-033 | not sent |
| AC-LR-034 | re-engagement runs; no points or tier messages |

Finish with the verification and reporting steps from `cursor-process-module.md`. Do not commit.
