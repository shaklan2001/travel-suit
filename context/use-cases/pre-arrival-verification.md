# Pre-Arrival & Guest Verification

Route `/prearrival`. Source: Travel & Hospitality Suite BRD, Pre-Arrival & Guest Verification. Menu group: Care.

## Screens

| Tab | Route | What it shows |
|---|---|---|
| Overview | `/prearrival` | KPIs, morning brief, readiness by stage, alerts, todos |
| Arrivals board | `/prearrival/queue` | Every arrival with Ready / Almost ready / Action needed. The file shows the readiness checklist, online check-in with the nine ID checks per guest, the touchpoint timeline (PA-01 to PA-14), and what the front desk and the PMS receive |
| Verification review | `/prearrival/review` | Borderline cases with checks, reason codes and Approve / Reject; authority reports with deadlines |
| Package readiness | `/prearrival/packages` | Traveller documents against the supplier ticketing deadline, six-month passport validity, ticket name match, transfer pickup |
| Pre-arrival rules | `/prearrival/rules` | About 50 BR-PA rules in five sections |

## Engine

`src/data/prearrival-engine.ts` is pure. `tasksOf` and `readinessOf` build the checklist (BR-PA-010, 025). `touchpointPlan` counts back from arrival, skips what is done, collapses late bookings into one message, and suppresses calls under 24 hours. `verifyGuest` runs BR-PA-040 to 049 and decides verified, needs_review or failed. Name similarity is a bigram Dice score, so "Neeraj K. Kapoor" against "Neeraj Kapoor" scores 0.92 and goes to review, as in EX-PA-004.

## Demo values

Arrivals (`src/data/prearrival-desk.ts`), aligned to the 8 Oct 2026 suite clock:

- GBF3K9AB Goa, ready, review-passed second guest.
- GBR7V2PA Udaipur, balance overdue, no ID yet.
- GBX7K2QM Goa, far out; the link goes on 13 Oct.
- GBH5N2LC Munnar, name variant in review.
- GBD8Q4RS Mumbai, foreign guests; one passport expired, verify at desk; Form C due.
- GBL6P1ZT Goa, late arrival about 01:00.
- GBU2Y7WE Munnar, 17-year-old lead guest, late booking.
- GBP4T8DX Dubai package, one traveller missing documents.
- GBP9R6KN Singapore package, passport validity and ticket name issues, deadline tomorrow.

Agents (`pa-` ids): Pre-Arrival Agent, Touchpoint Dispatcher, ID Verification, Traveller Documents, Add-on Offers, PMS Pre-registration, Authority Reports, Transfer & Flight Sync. Human gates: front-desk agent, verification reviewer, package operations, compliance.

Workflows: `wf-prearrival-journey`, `wf-prearrival-verify`, `wf-package-documents`.
