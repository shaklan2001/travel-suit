# Vibrium Suite Design Language

How every Vibrium suite looks, moves and reads. Written from the Travel Suite
(`src/styles/global.css`, `src/components/ui/WorkerAvatar.tsx`,
`src/data/team.ts`, `src/features/automation/TravelAgentsPage.tsx`,
`src/features/roi/SuiteRoiPage.tsx`). Copy this file into a new suite and follow it
in order: tokens, shell, components, workers, motion, content.

Reference brand: vibrium.ai. The suite should feel like the same product.

---

## 1. Principles

1. **Light, glassy, calm.** Pale blue-grey page, white glass cards, one blue-to-teal gradient used sparingly.
2. **One accent.** Blue `#2b6df6` is the only interactive colour. Teal appears only inside the gradient.
3. **Workers are people.** Every agent has a name, a face and a title. The product reads as "your team", not "your bots".
4. **It looks live.** Pulsing status dots, typing dots, hover motion. Nothing is labelled demo, mock or pending.
5. **Numbers first.** KPIs are large, tight, tabular. Labels are small and muted.
6. **Calm motion.** Short, eased, purposeful, and always switched off under `prefers-reduced-motion`.

---

## 2. Tokens

Define these on `:root`. Everything else is built from them. Never hard-code a hex in a component when a token exists.

```css
:root {
  color-scheme: light;

  /* Surfaces and text */
  --bg: #f4f9fb;            /* page */
  --bg-raised: #ffffff;     /* cards, inputs */
  --ink: #1a333c;           /* text */
  --muted: #657880;         /* secondary text */
  --line: #dde6ea;          /* borders, dividers */
  --muted-bg: #eef5f8;      /* quiet fills, hover, table head */
  --glass: color-mix(in srgb, var(--bg-raised) 80%, transparent);

  /* Brand */
  --accent: #2b6df6;
  --accent-ink: #ffffff;
  --accent-soft: color-mix(in srgb, var(--accent) 10%, transparent);
  --brand-gradient: linear-gradient(to right, #2c70f6, #00ccc5);

  /* Status pairs: text colour + soft background */
  --ok: #0f8f68;       --ok-bg: #e7f8f2;
  --info: #1a6f8a;     --info-bg: #e7f6fa;
  --warning: #9a6700;  --warning-bg: #fbf3e4;
  --critical: #dc3b3b; --critical-bg: #fdecec;

  /* Chart series */
  --series-1: #2a78d6;
  --series-2: #eb6834;

  /* Background waves */
  --wave-sky: #2a76e8;
  --wave-water: #16b8d4;
  --wave-green: #18b890;

  /* Shadow and focus */
  --shadow: 0 1px 2px rgba(26, 51, 60, 0.04), 0 8px 24px rgba(43, 109, 246, 0.06);
  --shadow-hover: 0 2px 4px rgba(26, 51, 60, 0.05), 0 16px 36px -8px rgba(43, 109, 246, 0.18);
  --ring: 0 0 0 3px rgba(44, 112, 246, 0.22);

  /* Type, motion, shape, layout */
  --sans: "Plus Jakarta Sans", "Segoe UI", sans-serif;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --radius: 0.875rem;
  --radius-lg: 1rem;
  --rail: 4.5rem;
  --sidebar-width: 16.5rem;
  --sidebar-pad: 0.75rem;
  --topbar-height: 3.75rem;
}
```

**Workflow node colours** (one per step type, used on the workflow chain):
trigger `#1a333c`, voice `#0b7f75`, chat `#6941c6`, worker `#2b6df6`,
message `#15803d`, wait `#667085`, condition `#b54708`, human `#9a6700`.

**Data-source tags** (ROI variables, one dot colour each): AI = accent,
client `#0e8f86`, benchmark `#7a4bb8`, market `#1d3461`, Vibrium `#56606e`,
estimate = warning, growth = ok, CX = wave-water, loss = critical.

### Colour rules
- Text is `--ink`; anything secondary is `--muted`. No pure black.
- Good is `--ok`, bad is `--critical`. Pair them with their `-bg` for badges.
- The gradient is for: primary buttons, the active pill tab, the active sidebar bar, thin top rules on hero cards, and gradient text on one highlighted word or title label. Nowhere else.
- Per-item colours (e.g. a KPI's colour) come from a local `--c` custom property, then are mixed: `color-mix(in srgb, var(--c) 9%, var(--bg-raised))`.

---

## 3. Typography

Font: **Plus Jakarta Sans** (400, 500, 600, 700, 800), loaded with `next/font/google`.
Body 15px, line-height 1.5, antialiased.

| Role | Size | Weight | Notes |
|---|---|---|---|
| H1 | 2rem | 800 | `letter-spacing: -0.03em`, line-height 1.12 |
| H2 | 1.3rem | 800 | `-0.02em` |
| H3 | 1.02rem | 800 | `-0.02em` |
| Lede | 0.98rem | 400 | `--muted`, max-width 46rem |
| Kicker | 0.72rem | 600 | uppercase, `letter-spacing: 0.1em`, `--accent` |
| Meta | 0.8rem | 400 | `--muted` |
| KPI number | 1.85rem | 800 | `-0.03em`, tabular-nums |
| Hero number | clamp(2.8rem, 5vw, 4.2rem) | 800 | `-0.04em`, tabular-nums |
| Table head | 0.7rem | 700 | uppercase, `0.06em`, `--muted` |

Every number uses `font-variant-numeric: tabular-nums`. Negative values use `--critical`.

Gradient text (title labels, one highlighted word):

```css
.gradient-text {
  background: var(--brand-gradient);
  -webkit-background-clip: text; background-clip: text;
  color: transparent;
}
```

---

## 4. Shell and layout

- **Page background:** `--bg` with a fixed, non-interactive wave wallpaper at 22% opacity: three soft radial washes (blue top-left, teal right, green bottom) plus three layered wave paths filled with vertical gradients (`--wave-sky`, `--wave-water`, `--wave-green`, opacity 0.30 → 0.03).
- **Sidebar:** sticky, full height, 16.5rem wide, `--sidebar` at 82% with `backdrop-filter: blur(18px) saturate(1.3)`, 1px right border. Collapses to a 4.5rem icon rail (⌘B). The collapsed state is restored before first paint by a tiny inline script, so the rail never jumps. Width only animates after hydration. Collapsed rail shows one fixed-position tooltip per hovered item.
- **Nav link:** 2.4rem tall, 0.7rem radius, 1.125rem line icon, muted. Hover: muted-bg and the icon scales to 1.06. **Active:** a blue-to-teal tint background, a 3px gradient bar on the left edge, ink text weight 600, accent icon.
- **Featured nav link:** accent text, a faint gradient background even when inactive, a twinkling icon and a small gradient pill badge (e.g. "TEAM"). Use it for one link only: the page you want to highlight.
- **Top bar:** sticky, 3.75rem, `--bg` at 94% with `blur(18px) saturate(1.4)`, bottom hairline, breadcrumb on the left (Suite › Group › Page), command-palette search ("Jump to…", ⌘K) on the right.
- **Page:** `max-width: 1240px`, centred, padding `1.9rem 2rem 3rem`. Sections are spaced `1.75rem`.
- **Header block:** kicker, H1, lede. Always in that order.
- **Mobile (≤980px):** sidebar becomes a drawer with a scrim, grids collapse to one column, drawers become bottom sheets with a grab handle.

Icons are 24×24 inline SVG, `stroke="currentColor"`, `strokeWidth 1.75`, round caps and joins, no fill.

---

## 5. Surfaces and components

### Card (glass)
```css
.card {
  background: var(--glass);
  backdrop-filter: blur(10px);
  border: 1px solid color-mix(in srgb, var(--line) 85%, #fff);
  border-radius: var(--radius-lg);   /* 1rem */
  box-shadow: var(--shadow);
}
```
Hover for interactive cards: lift `translateY(-2px)` (3px on team cards), swap to `--shadow-hover`, tint the border toward the accent.

### KPI tile
Label (0.82rem muted), big number, delta chip in a green pill (`--ok-bg`/`--ok`, 0.72rem, 600). A 2px gradient line sits on top and grows left to right on hover (`scaleX 0 → 1`, 360ms). A 4-up grid, `0.85rem` gap.

### ROI tile (KPI book)
White raised tile, `0.9rem` radius, name (0.82rem, 700, two-line clamp), value (1.35rem, 800), muted caption, then a dashed-top code line with the formula. State colour comes from `--c`:
- `lit`: border mixed 60% of `--c`, fill 6%
- `on` (selected): solid `--c` border, fill 9%, 3px ring of `--c` at 22%
- A compare line is `--ok` when better and `--critical` when worse.

### Buttons
- **Primary:** gradient fill, white text, 0.65rem radius, weight 600, shadow `0 6px 14px -6px rgba(44,112,246,.45)`. Hover: `brightness(1.05)` and a deeper shadow. Active: `translateY(1px) scale(.98)`. Disabled: 55% opacity, no shadow.
- **Ghost:** white, 1px `--line` border. Hover tints the border 35% toward the accent.
- **Link button:** accent text, weight 600, underline on hover.
- Floating action: a pill, gradient fill, fixed bottom-right (used to open the configure sheet on mobile).

### Tabs
- **Pill tabs (section tabs):** rounded track with a 1px border and 80% white fill. The active pill is the **gradient** with a blue shadow `0 6px 16px -6px rgba(44,112,246,.55)`. Inactive pills are muted and gain a `--muted-bg` fill on hover.
- **Segmented filter:** same track, but the active segment is solid **ink** with a `--bg-raised` label. A count goes in a bold `<b>`.
- Use `role="tablist"`, `role="tab"` and `aria-selected`.

### Chips and badges
- **Chip:** pill, 1px `--line` border, 70% white fill, 0.74rem, muted. A *channel* chip uses `--info-bg` / `--info` with no border.
- **Autonomy badge** (how far an agent may act on its own): pill, 0.74rem, weight 700.
  `fully_auto` = ok pair, `auto_with_approval` = info pair, `draft` = warning pair, `suggest` = muted pair.
- **Hero badge:** a translucent white pill on dark hero; the hot one is the gradient with a teal glow.

### Tables
Full width, 0.86rem, rows separated by a `--line` hairline. The header is the small uppercase muted style on a 60% `--muted-bg`. Wrap in `.card.table-wrap` (no padding, `overflow-x: auto`). Numeric cells right-aligned and tabular. A card containing a table has no inner padding.

### Notes and callouts
Muted 0.82rem note text; a callout is a rounded block on `--warning-bg` (caution) or `--muted-bg` (info), 0.85rem, line-height 1.6.

### Drawers, sheets and modals
- **Modal panel (e.g. the Squad modal):** 1.2rem radius, header on `--bg-raised` with a bottom hairline, body on `--bg` at 96%, scrim behind.
- **Bottom sheet:** 1.25rem top radius, grab handle (2.5rem × 0.25rem, `--line`), scrim `rgba(16,32,40,.16)`, slides up 300ms `--ease-out`.
- **Side rail (configure inputs):** sticky white card, 1rem radius, quiet shadow `0 10px 30px -24px`.

### Charts
Single-series horizontal bars and stacked weekly columns, built with plain HTML/CSS (no chart library).
- Bar fill `--series-1`; second series `--series-2`. Never use the brand gradient for data.
- Bars grow on load (`grow-x` / `grow-y`, 700ms ease-out).
- A tooltip appears on hover **and** focus, and every chart has a visually-hidden data table for screen readers.
- Funnel rows: label, track (0.65rem tall, `--muted-bg`), count, percentage.

### Dark hero (ROI sales view)
One dark hero card is allowed per page, for the headline number:
radius 1.5rem, white text, a navy diagonal gradient (`#081634` → `#0d2c6b` → `#08506f`, 135°) with two radial washes (teal `rgba(0,204,197,.55)` top-right, blue `rgba(44,112,246,.75)` bottom-left), a blurred teal glow, and a deep shadow `0 30px 60px -30px rgba(8,22,52,.7)`. Kicker in `#8ff7ef`, 0.14em tracking. The big figure is white-to-mint gradient text. Ghost buttons on it are translucent white with `blur(6px)`.

### Light hero (ROI model view)
Glass card, 3px gradient rule across the top, a large number on the left and a 4-up stat strip on the right separated by 1px vertical dividers.

---

## 6. Digital workers (agent identity)

Every agent is shown as a person.

### Data (`src/data/team.ts`)
```ts
TEAM[agentId] = { name: "Diya Kapoor", title?: "Detail Extractor", gender: "f" | "m", photo?: "/team/diya.jpg" }
```
- Keyed by **agent id**, one place to rename anyone.
- `identityOf(agent)` returns `{ name, firstName, title, gender, seed, photo }`. If an agent has no persona it falls back to its own name.
- The **title** is the function (Intent Router, Rate Desk, Quote Builder). Agents already named like a person keep that first name, so what a customer hears matches the roster.
- One person covering several agents shares one name, so they get one face (`seed` = name).
- Names are modern Indian first and last names, mixed across regions and communities, and balanced between women and men.
- `agentsForLabel(label)` maps a workflow step label ("Meera", "Fare Compare · Stay Match") back to its agents so steps can show faces.

### Portrait (`WorkerAvatar`)
- A drawn SVG portrait, deterministic from the seed (a small hash and PRNG), so the same name always gets the same face and nothing is fetched.
- Picks from: 5 skin tones, 5 hair colours, 8 gradient backdrops, 10 clothing colours, 4 collars (crew, V, blazer, kurta band collar), five hairstyle variants per gender, glasses, beards and moustaches for men, bindi and earrings for women.
- If `photo` is set, the photo replaces the drawing. Use real headshots when you have them; keep them square and about 256px.
- Sizes: `xs` 1.5rem, `sm` 2.1rem, `md` 3rem, `lg` 4.25rem. All circular, with a 2px white ring and a soft shadow.
- `online` adds a green status dot with a pulsing ring.
- `aria-hidden` always. The name sits next to it as real text.

### Where workers appear
- **Team card (grid):** portrait `lg`, name (H3), gradient title, role in muted text, a speech-bubble line ("Hi, I'm Diya." + summary, clamped to 2 lines, expands on hover), channel chips, then a footer with the autonomy badge and links to its processes.
- **Agent tile (inside a process card):** portrait `md`, uppercase gradient title label above the name, role below, a "typing" indicator top-right, summary, autonomy badge and channels.
- **Squad modal:** the same face and name on each agent card with a "Live · version" tag.
- **Workflow step:** under the step label, a row of overlapping `xs` faces and the name ("Aarav Mehta"). Only on worker, voice and chat steps.
- **Process card header:** a stack of up to five `xs` faces (overlap −0.45rem) and "9 agents".
- **Team strip:** up to 14 `sm` faces overlapping by −0.55rem; hovering one lifts it and spreads it from its neighbours. "+N" for the rest.

### The Agents page pattern (copy this for every vertical)
1. Kicker "Your <vertical> team", H1 "<Vertical> Agents", one-sentence lede.
2. **Team strip card:** faces, "N agents on shift" with a pulsing dot, counts (talk to customers / work the systems / processes), and jump chips to each process.
3. **One card per process.** Header: bot icon, process name (links to it), face stack and count. Body: the one-line description, then a **Conversational** group and a **Functional** group (small uppercase muted group titles). Analytical agents go under Functional.
4. Agent tiles in an auto-fill grid, `minmax(min(19rem, 100%), 1fr)`.
5. The sidebar link is the featured one, directly under the ROI link.

Do not add reassignment dropdowns unless the product really lets people remap agents. The page tells people who is on the team and what each does.

---

## 7. Motion

Rules: durations 120–420ms for UI, up to 700ms for data growth, ambient loops 1–3s. Easing is `--ease-out` for entrances and lifts. Every animation below stops under `prefers-reduced-motion: reduce`.

| Where | What |
|---|---|
| Cards, KPI tiles | lift 2–3px, shadow swaps to `--shadow-hover`, 220–260ms |
| KPI top rule | gradient line grows left to right on hover |
| Primary button | hover brighten + deeper shadow; press scales to .98 |
| Nav link | icon scales to 1.06 on hover |
| Featured nav icon | slow twinkle (scale 1.12, rotate 12°, 3.2s loop) |
| Team card entrance | rise 10px and fade in, 420ms, staggered 60ms per column |
| **Avatar on hover** | face lifts and scales 1.06; a conic brand-gradient ring fades in and spins (2.8s); head tilts −4°; eyes blink every ~2.6s; smile swaps to a grin; ponytails sway |
| Status dot | pulse ring (scale to 2.4, fade) every 2.4s |
| Typing indicator | three 4px dots bob in sequence, 1.3s loop |
| Working step | dot blinks (opacity .45) every 1s |
| Process card bot icon | bobs on hover |
| Bars and funnels | grow from the left, 700ms |
| Panels and sheets | slide 300ms ease-out; scrim fades 220ms |
| Sidebar width | 280ms ease-out, only after hydration |

The rotating ring uses an animatable custom property:
```css
@property --wa-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
@keyframes wa-spin { to { --wa-angle: 360deg; } }
.worker-avatar::before { background: conic-gradient(from var(--wa-angle), #2c70f6, #00ccc5, #9b7bfc, #2c70f6); }
```

---

## 8. Content and voice

- **Client-neutral.** Never name a specific customer in UI copy ("your business", "your team"). The suite is shown to many clients.
- **Looks live.** No "demo", "mock", "pending", "not connected", "UAT" or "synthetic" in anything a user can see. Integrations show as connected and workflows as live. (Code comments and identifiers may keep those words.)
- **Plain and short.** Sentences state what an agent does and where it stops: "Drafts the reply. A person sends it." Avoid buzzwords.
- **Honest limits.** Say what an agent never does ("It never promises a refund"). This is a feature, and it builds trust.
- **Speech bubble.** Agents introduce themselves in the first person: "Hi, I'm Kiara." Keep it to a single greeting.
- **Section naming.** Group by what people do: Plan, Book, Care, Audit. Keep call quality and compliance in its own Audit section, away from sales.
- **ROI.** Derive figures only from the process KPI book. Mark inferred variables with an "estimate" tag; defaults are placeholders the user can edit in place. Money uses the Indian grouping: `₹${n.toLocaleString("en-IN")}`, and short forms `₹1.2 L` (lakh) and `₹3.5 Cr` (crore).

---

## 9. Accessibility

- Focus ring: `2px solid var(--accent)`, offset 2px; inputs and tiles use `--ring`.
- All motion honours `prefers-reduced-motion`.
- Decorative avatars and icons are `aria-hidden`; names are real text.
- Charts have a hidden data table; tooltips open on focus too.
- Colour is never the only signal: badges carry text, deltas carry a sign.
- Touch targets stay at least 2.4rem tall.
- Contrast: body text `--ink` on `--bg-raised`; muted text only at 0.8rem and above.

---

## 10. Porting to a new suite

1. Copy the `:root` token block, the `body` base styles and the font setup.
2. Copy the shell: wave wallpaper, sidebar, top bar, `.page`, `.page-header`, `.kicker`.
3. Copy the components in section 5 as needed (card, KPI, buttons, tabs, chips, table).
4. Copy `WorkerAvatar.tsx` and `team.ts`; replace the `TEAM` map with that suite's agent ids and names.
5. Build the Agents page from the pattern in section 6 and add the featured nav link under ROI.
6. Replace workflow node colours only if the new suite has different step types.
7. Keep the gradient, font, radius, shadow and motion rules unchanged. That is what makes it read as the same product.
8. Run the section 8 content checks before showing it to anyone.

### Class name quick reference
`.card` `.kpi-grid` `.kpi` `.kicker` `.lede` `.meta` `.chip` `.chip.channel`
`.autonomy-badge.{fully_auto|auto_with_approval|draft|suggest}` `.primary-button`
`.ghost-button` `.segmented` `.roi-tabs` `.table-wrap` `.nav-link` `.nav-link-featured`
`.nav-badge` `.worker-avatar.{xs|sm|md|lg}` `.worker-status` `.team-grid` `.team-card`
`.crew-banner` `.crew-card` `.crew-tile` `.crew-working` `.flow-crew` `.rx-hero` `.kx-tile`
