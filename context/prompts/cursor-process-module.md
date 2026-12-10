# Cursor prompt: build a Travel Suite process module from a BRD (end to end)

Paste everything below the line into Cursor (Agent mode). First replace the three placeholders in the **Inputs** block. For Loyalty & Re-engagement, use `cursor-loyalty.md` instead, which already has them filled.

---

You are adding one new process module to the Vibrium Travel Suite, a Next.js 16 / React 19 / TypeScript app in this repo. Build it end to end, from the rules engine to the screens and wiring, and verify it. Follow the existing modules exactly. **Booking, Pre-arrival, Concierge, Disruption and Upsell** are the reference implementations. Read them before you write anything.

## Inputs

- **BRD text:** `context/brd/<BRD_FILE>.txt`. Read all of it: rules (BR-xx-nnn), scenarios, templates, call scripts, exception scenarios (EX-xx-nnn), acceptance criteria (AC-xx-nnn), screens (W-xx-nn).
- **Module id:** `<MODULE_ID>`. A short lowercase slug; it becomes the route `/<MODULE_ID>`.
- **Prefix:** `<PREFIX>`. Two letters for engine and agent ids, for example `lr`.

## Read first, in this order

1. `AGENTS.md`. This Next.js version has breaking changes. If you need any Next API beyond plain components, read the guide in `node_modules/next/dist/docs/` first. The existing modules need none.
2. `src/data/types.ts`: `ProcessModule`, `QueueKind`, `AgentCard`, `MapStep`, `StoryStep`, `AlertItem`, `TodoItem`, `QueueCase`, `ModuleDashboard`.
3. `src/data/book.ts`: the `PROCESSES` array. Read the `upsell` and `disruption` entries completely; your entry mirrors them.
4. The reference module files:
   - engines: `src/data/upsell-engine.ts`, `src/data/disruption-engine.ts`
   - sample data: `src/data/upsell-desk.ts`, `src/data/disruption-desk.ts`
   - screens: `src/features/upsell/*.tsx`, `src/features/disruption/*.tsx`
5. Wiring points:
   - `src/features/processes/QueuePage.tsx` (switches on `queueKind`)
   - `src/features/processes/SectionPage.tsx` (switches on `processId` and `section`)
   - `src/components/layout/SuiteShell.tsx` (`NavGlyph`, one icon per module id)
   - `src/data/team.ts` (`TEAM` personas, keyed by agent id)
   - `src/data/workflows.ts` (`WORKFLOWS`)
6. `src/data/booking-engine.ts` for shared helpers: `DESK_NOW = "2026-10-08T10:00"` (the suite clock), `toMs`, `fromMs`, `addDays(value, days, time?)`, `fmtDate(value, withTime)`, `money(amount, currency)` and `round2`.
7. `src/styles/global.css` for the existing classes, so you add no new CSS.
8. `context/use-cases/upsell.md` and `context/use-cases/index.md` for the documentation format.

## Hard rules for the product

- **Client-neutral.** Never use a client's name or brand anywhere in the UI or data (no "Thomas Cook", "TCIL" and so on). Properties are generic, for example "Sea Breeze Resort, Goa".
- **Must look live.** No "demo", "mock", "sample", "pending integration", "not connected", "coming soon" or "placeholder" wording in the UI. Data reads as real operations on the suite clock (8 Oct 2026, 10:00). Only `context/use-cases/*.md` may say which numbers are placeholders.
- **Show the whole operating model together:** voice agent, WhatsApp agent, worker agents, workflows and human gates. Every module has one conversational voice agent, one WhatsApp agent, 4–6 worker agents, 3 workflows, and human gates shown as `case-block gate active`.
- **The BRD's numbers must reproduce exactly.** Every worked example and every acceptance criterion with a concrete value must come out of the engine functions, not be typed into the UI. Boundary criteria are inclusive or exclusive exactly as the BRD says.
- **Reuse the shared sample world** so modules cross-link. Use existing booking refs and guests where they fit:
  - GBX7K2QM: Rohit Sharma, Goa family, 20–23 Oct
  - GBP8L3VD: a EUR package, on request
  - GBD5X1KA: Arjun Menon, Dubai, disruption case DC-2201
  - REQ-4830: room 305 AC complaint, Anil Deshpande, booking GBK4C8AD
  - GBA3N7RS: Kavya Rao, Gold tier, anniversary
  - Concierge requests in `concierge-desk.ts`, disruption cases in `disruption-desk.ts`, sales in `upsell-desk.ts`
- **Language:** plain English. Short sentences in the UI. Rule ids appear in small explanatory text, for example "(BR-UP-029)".

## Files to create

### 1. `src/data/<MODULE_ID>-engine.ts`

Pure TypeScript, with no React and no `"use client"`.

- `export { DESK_NOW, fmtDate, money } from "./booking-engine";` and import `toMs`, `fromMs`, `addDays` and `round2` from there.
- `export const <PREFIX_UPPER>_RULES = { ... }`: every configurable BRD parameter, with its default value.
- Typed catalogues from the BRD, such as scenarios, tiers, triggers or templates, as `export const` arrays.
- One pure function per decision the BRD describes, each returning the result plus a human-readable `why` or `workings` string and the rule id. Examples: classify, eligibility gate (first failing rule wins, returning `{ code, rule, reason }`), score or rank, price, compute amounts, deadlines, caps, suppression.
- Every function takes the evaluation time as a parameter. Never call `Date.now()`.

### 2. `src/data/<MODULE_ID>-desk.ts`

Sample data: 6–10 records chosen so that, together, they exercise every major rule, including:

- the BRD's worked examples;
- at least one record blocked by each hard exclusion;
- one per human gate;
- one per exception scenario you can show.

Each record gets a one-line `note` explaining what it demonstrates, written as operations text, not test text. Also include:

- a performance block (KPIs, by-category table, holdout if the BRD has one);
- presets for any tester.

### 3. `src/features/<MODULE_ID>/` screens

3–5 components. Map the BRD's W-xx screens onto:

- **Workspace (the `/queue` tab).** A client component with a list on the left and a file panel on the right (`bk-desk` → `bk-list` + `case-file bk-file`). It shows:
  - the selected record's facts (`brief-rows`) and its decision with the engine's reasoning;
  - what was held back and why (a table of code, reason and rule);
  - messages or timeline (`bk-timeline`);
  - the human gate.

  Add "what if" toggle chips (`bk-options` with `chip`/`chip active`) that change the input and re-run the engine live.
- **Extra tabs (2–3).** For example a board or queue, a calculator or tester, performance/experiments, and catalogue plus rules.
- **Rules tab.** A "Try the thresholds" table with number or time inputs pre-set on the AC boundary values, the catalogue table, and a full rule table with columns ID, Rule, Default, Mode (`status-pill` for Fixed, `status-pill warn` for Toggle, `status-pill ok` for Always on).

Component rules:

- Use `"use client"` only where there is state. A server component must never import anything from a `"use client"` file; put shared helpers in a plain `.ts` file.
- Reuse these existing classes only:
  - layout: `stack`, `section`, `card table-wrap`, `case-file`, `case-file-head`, `case-block`, `case-block gate active`, `brief-rows` (`div.filled > dt + dd`)
  - lists and status: `agent-status` (li.done/pending/skipped/working with `<i/><span><strong/><small/></span><em/>`), `segmented`, `chips`, `chip`, `kicker accent`, `status-pill` (ok/warn/critical)
  - booking-desk classes: `bk-desk`, `bk-list`, `bk-rows`, `bk-row(.active)`, `bk-row-top`, `bk-row-title`, `bk-row-meta`, `bk-file`, `bk-banner(.warn/.critical)`, `bk-money`, `bk-total`, `bk-foot`, `bk-components`, `bk-options`, `bk-check`, `bk-timeline`, `bk-strip`, `bk-crit(.positive/.neutral/.negative)`, `bk-lede`, `case-cell`
  - buttons: `primary-button`, `ghost-button`
- React keys must be unique. When a list can repeat labels, combine the label with the index.
- Format dates with `fmtDate` and money with `money(amount, currency)`. Never show raw ISO strings.
- Accessibility: buttons have `type="button"`, toggles use `aria-pressed`, tabs use `role="tab"` and `aria-selected`, inputs have `aria-label`.

## Wiring (all required)

1. `src/data/types.ts`: add `"<MODULE_ID>"` to the `QueueKind` union.
2. `src/features/processes/QueuePage.tsx`: import the workspace component and render it when `processModule.queueKind === "<MODULE_ID>"`.
3. `src/features/processes/SectionPage.tsx`: import each extra-tab component and render it for `processId === "<MODULE_ID>" && section === "<slug>"`.
4. `src/components/layout/SuiteShell.tsx`: add an `if (id === "<MODULE_ID>")` branch in `NavGlyph`, a 24×24 stroke icon built with `<Glyph>` like its neighbours.
5. `src/data/team.ts`: one persona per agent id, `"<PREFIX>-xxx": { name, title?, gender }`. Give the voice and WhatsApp agents a `title`. Use realistic Indian names, none reused from other modules.
6. `src/data/book.ts`: insert a full `ProcessModule` entry before the `{ id: "reservations",` entry, with every field the `upsell` entry has:
   - `id`, `name`, `menuLabel`, `group` ("Plan" | "Book" | "Care" | "Audit"), `oneLiner`, `roles`, `queueKind`, `workspaceLabel`, `extraTabs`;
   - `storyTitle` and a 4-step `story`, plus 2 `moreStories`;
   - `dashboard` (stages and 7 days, 2–8 Oct);
   - 4 `kpis`, a `brief` that names real records from your desk file, 3 `alerts`, 3 `todos`;
   - 7–8 `agents` (ids `<PREFIX>-…`, kinds conversational/analytical/functional, autonomy fully_auto/auto_with_approval/suggest);
   - `phases`, 7–9 `steps`, and 5 `cases` that match your desk records.
7. `src/data/workflows.ts`: insert 3 workflows before `{ id: "wf-post-trip",`, with ids `wf-<MODULE_ID>-…`, `processId: "<MODULE_ID>"`, status "live", and node kinds from trigger, voice, chat, worker, message, wait, condition, human.

## Documentation

- `context/use-cases/<MODULE_ID>.md`: in the same format as `upsell.md`, covering routes, screens mapped to W-xx ids, code files, every sample record and what it shows, the calculator defaults, and a line saying which figures are placeholders.
- `context/use-cases/index.md`: add one table row after the last module's row.

## Verify before you say it's done

1. `npx tsc --noEmit -p .` must pass with zero errors.
2. Engine check: write a throwaway script outside `src/` that imports the engine and desk, runs every record through every decision, and prints the results. Run it with `npx tsx <script>`. Compare against every worked example and every AC-xx with a concrete number. Fix the engine, not the expected values, until all of them match, then delete the script.
3. Browser check: run the dev server (`npm run dev`, port 3000), then:
   - open `/<MODULE_ID>`, `/<MODULE_ID>/queue` and every `/<MODULE_ID>/<slug>`;
   - click through the list, every toggle and every calculator;
   - confirm there are no console errors, no raw ISO dates, no "undefined" or "NaN", and no layout overflow at 1440 px width.
4. Search the UI text for forbidden words (demo, mock, sample, placeholder, pending integration, client names). There must be none.
5. Do not commit. Report:
   - what was built, per tab;
   - which BRD figures and ACs you reproduced, with values;
   - anything in the BRD you deliberately simplified.
