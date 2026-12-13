
# ARES Frontend Redesign: Master Prompt for Antigravity

> **How to use:** Put `ARES_DESIGN_AND_ARCHITECTURE.md` in the repo root (or `/docs`). Open the ARES repo in Antigravity, start in **Planning mode**, and paste everything below the line.

---

## 0. Your role and the mission

You are a senior product designer and staff frontend engineer. Redesign the **entire ARES frontend** (`frontend/`, Next.js 14 App Router + Tailwind + shadcn/Radix) so it feels like a calm, editorial, citation-first research product rather than a "cyber mission-control" dashboard.

**Design reference: Perplexity (perplexity.ai).** Take its *design philosophy*, not its assets. Do not copy its logo, wordmark, proprietary fonts or illustrations. Keep ARES's own logo (`/ares-logo.png`) and `/ares-reveal.webm`.

**Read first, completely:** `ARES_DESIGN_AND_ARCHITECTURE.md`. It is the source of truth for routes, components, API contracts, SSE events and known bugs. Section 8 (audit findings) and Section 9.1 (functional invariants) are binding.

### What "Perplexity-like" means for ARES

1. **Library, not laboratory.** Warm, quiet, typographic. Whitespace and type hierarchy do the work; decoration does not.
2. **One accent, used sparingly.** A single teal marks actions, links, citations and the active state. It is never a flood fill, glow or gradient.
3. **Answer-first.** The research report is the hero of the product. Telemetry supports it and stays out of the way until asked for.
4. **Citations are first-class UI.** Numbered source chips, hover previews and source rails are the signature interaction.
5. **Editorial typography.** A serif for long-form report prose, a clean grotesk for UI, mono only for machine data.
6. **Hairlines over shadows.** 1px borders, restrained elevation, pill-shaped controls.
7. **Dark-first, light-ready.** Default dark (near-black with a slight warm-violet cast). Light mode is a warm cream "paper" theme.

---

## 1. Hard constraints (never break these)

- **Do not change** anything in `src/lib/api/**`, `src/lib/hooks/useSSE.ts`, `useAuth.tsx`, `middleware.ts`, `next.config.mjs` rewrites, or any backend contract. The only allowed edit in `lib/` is the type fix in §9 (`'critic'` in `AgentEvent['agent_name']`).
- **Do not rename or remove routes.** All 10 routes in the doc (§5) must keep working. New routes may be added (see Phase 6).
- Preserve every functional invariant in Doc §9.1: 5-stage swarm monitoring, task DAG, live filterable activity feed, SSE state badge, HITL banner + modal (Approve / Request Revision with required notes / Reject), `[SOURCE N]` chips, source/evidence drawers with cross-linking, claim confidence meters, critic accordions, PDF/DOCX/Markdown export, 40-language selector, drag-and-drop upload (PDF/DOCX/TXT, 20 MB), and all token and evaluation visualisations.
- **No new heavy dependencies.** Allowed: `next-themes` (already installed, wire it up), `next/font/google`. Charts stay hand-coded SVG. No chart library, no animation library (CSS transitions only).
- Keep the existing test suite green (`vitest`). Do not delete tests. Update selectors only if markup you changed demands it, and preserve existing `aria-label`s and roles.
- Do **not invent data.** If a number or label in the UI is hardcoded (see Doc §8.2), either bind it to a real endpoint or remove it. Never replace one fake value with another.

---

## 2. Design tokens

### 2.1 Colour (semantic, theme-aware, HSL CSS variables)

Replace the single `:root` block in `globals.css` with a `:root` (light) and `.dark` (dark) pair. Wire `next-themes` (`attribute="class"`, `defaultTheme="dark"`, `enableSystem`) in `layout.tsx` and add a theme toggle (Light / Dark / System) in the header user menu.

Note: Perplexity publishes no official token spec and public sources disagree slightly on its exact teal. Treat the values below as the ARES palette, **inspired by** the reference. Do not try to match Perplexity pixel for pixel.

**Dark (default)**

| Token | Hex | Use |
|---|---|---|
| `--background` | `#100E12` | App canvas |
| `--surface-sunken` | `#0B0A0D` | Code wells, activity-feed terminal, input wells |
| `--card` | `#17151A` | Cards, panels |
| `--popover` / `--elevated` | `#1D1B21` | Drawers, popovers, modals, dropdowns |
| `--border` | `#2A2730` | All hairlines (1px) |
| `--border-strong` | `#3A3642` | Hover and focus-adjacent borders |
| `--foreground` | `#ECEAE6` | Primary text |
| `--muted-foreground` | `#A19EA6` | Secondary text |
| `--subtle-foreground` | `#6F6C75` | Tertiary text, placeholders (not for essential info) |
| `--primary` | `#32B8C6` | Teal accent: CTA, links, citation chips, active nav, focus ring |
| `--primary-foreground` | `#0B1B1D` | Text on a teal fill |
| `--primary-soft` | `#32B8C6` @ 12% | Tinted backgrounds for chips and selected rows |

**Light ("paper")**

| Token | Hex |
|---|---|
| `--background` | `#FBF9F5` |
| `--card` | `#FFFFFF` |
| `--surface-sunken` | `#F3F0EA` |
| `--border` | `#E6E1D6` |
| `--foreground` | `#27251E` |
| `--muted-foreground` | `#6B675E` |
| `--primary` | `#016A71` (white text on it) |

**Status colours** (muted, always paired with an icon or label, never colour alone):
`running` = `--primary` (with a slow pulse dot) · `verified/supported` `#5FBF8F` · `paused/awaiting_approval` `#E8B04F` · `failed/contradicted` `#EF6B73` · `queued/neutral` = muted-foreground. Provide light-mode variants with the same hue and lower lightness so contrast ≥ 4.5:1.

**Agent colours** (used only as 6–8px dots, 2px left rules, small glyphs and chart series; **never** as large fills):
Planner `#7DA7F2` · Researcher `#6CCB9A` · Supervisor `#B197F5` · Critic `#E8B04F`. Light-mode darker variants: `#3F6FD1`, `#1E8A5A`, `#7A5AD6`, `#B67A12`. Planner moves off cyan so it never competes with the teal accent.

Expose everything through Tailwind (`tailwind.config.ts`): `bg-card`, `text-muted-foreground`, `border-border`, `bg-surface-sunken`, `text-agent-planner`, `text-status-verified`, etc. **After this redesign no component may use raw palette classes** (`bg-white`, `text-slate-*`, `bg-slate-*`, `border-slate-*`, `bg-blue-*`, `bg-amber-50`, `bg-red-50`, `emerald-100`, etc.) or hex literals. Add a CI-style script (`npm run check:colors`) that greps for them and fails if any remain.

### 2.2 Typography

Load via `next/font/google` **with `variable:`** (this also fixes the `--font-inter` bug in Doc §8.3):

- **UI sans:** `Hanken Grotesk` → `--font-sans` (closest free analogue to the grotesk used by the reference). Fall back to `Inter` if unavailable in the installed Next version.
- **Reading serif:** `Newsreader` → `--font-serif` (opsz axis on if supported).
- **Mono:** `JetBrains Mono` → `--font-mono`.

**Rules for when to use each (strict):**

| Face | Use for | Never for |
|---|---|---|
| Sans | All UI: headings, buttons, labels, nav, tabs, form fields, table text, card titles | n/a |
| Serif | **Report body prose** (summary, findings, observations, limitations), the mission's research question when displayed as a heading, empty-state headlines on `/` and `/login` | Buttons, nav, tables |
| Mono | UUIDs and short IDs, token counts, costs, latency, timestamps in logs, activity-feed lines, citation keys, code | Headings, buttons, descriptions, form labels, nav |

**Remove** the blanket `font-mono uppercase tracking-wider` pattern everywhere. Use **sentence case**. Uppercase is allowed only for tiny table column headers (11px, `tracking-[0.04em]`, muted).

**Scale** (px / line-height / weight): Display 36/44/500, -0.02em · H1 26/34/500 · H2 19/28/500 · H3 15/22/500 · Body 14.5/22/400 · **Report body (serif) 17/29/400, max measure 68ch** · Small 13/20/400 · Caption 12/16/400 · Micro 11/14/500. Maximum weight is 600 (rare); default emphasis is 500.

### 2.3 Shape, spacing, elevation, motion

- Radius: controls `8px` · cards `12px` · chips, badges, tabs, search and composer inputs `9999px` (pill) · drawers square on the edge, 16px top corners on mobile.
- Spacing on a 4px grid. Card padding 20–24px. Page gutter 24px (16px mobile). Section gap 32px. Max content width 1200px; report column 720px.
- Elevation: **borders first**. Shadows only on popovers, modals, drawers (`0 8px 32px rgb(0 0 0 / .35)` dark, softer in light). Remove all glows, radial blue backgrounds, the dot-matrix grid, gradient top bars on stat cards, "cyber-cornered" frames and `shadow-xl` on every card.
- Motion: 150ms ease-out for hover/focus, 200ms for drawers/popovers. The only looping animation is the live-status dot. Respect `prefers-reduced-motion` everywhere, **including pausing the login video and showing a still poster frame**.
- Focus: visible 2px teal ring with 2px offset on every interactive element.

---

## 3. Application shell

**Sidebar (`Sidebar.tsx`, `AppShell.tsx`)**
- Width 248px; collapsible to a 64px icon rail (persist in `localStorage`); mobile = slide-over sheet. Same background as the canvas, separated by a 1px border (not a darker panel with a blue glow).
- Top: logo + "ARES" wordmark (no "PRO" badge, no subtitle). Below it, a prominent pill **"+ New mission"** button.
- Groups: **Workspace** (Mission Control, Missions), **Observe** (Token usage, Evaluations, Guardrails *[new, Phase 6]*). Footer: Settings, Product tour, user menu (avatar, theme toggle, sign out).
- **Delete** the fake `NEW` / `LIVE` / `EVAL` badges, the static "Gemini 3.1 Flash ACTIVE" card, the 2×2 agent telemetry grid, and the "WAL MODE" footer. Active nav = teal text + `--primary-soft` background pill + 2px teal left indicator.
- `⌘1–5` labels: either implement a real global key handler (and an optional `⌘K` command palette using the existing Radix dialog) or remove the labels. Prefer implementing; skip the palette if it threatens scope.

**Header (`PageHeader.tsx`)**
- 56px, transparent over canvas, 1px bottom border, `backdrop-blur` only when content scrolls beneath. Left: breadcrumb or page title (sans, H2). Right: **system status popover** (dot + "All systems operational"; opens a panel with real `/api/v1/health` result and the failover-chain order), theme menu, primary action where relevant.
- Remove the "ARES OS ONLINE" pill and the uppercase `INITIALIZE MISSION` CTA.

**Overlay coordination (fixes Doc §8.5).** Define one z-index scale in Tailwind and use it everywhere: `wxo 40 < tour 50 < drawer 60 < modal 70 < toast 80`.
- Toasts (`sonner`) → **top-right**, offset below the header.
- watsonx Orchestrate launcher → keeps bottom-right; hide it on `/login`; add `bottom: 24px; right: 24px` safe margin and reserve it when drawers are open on mobile.
- `AresGuidedTour` → move out of the bottom-right. Render as an anchored popover/coach-mark next to the target nav item (desktop) or a bottom sheet (mobile). Keep the 7 steps and the `ares_tour_completed_v1` key. Never auto-open on `/login`.

---

## 4. Screen-by-screen direction

### `/login`
Minimal and cinematic. Keep `/ares-reveal.webm` as a full-bleed muted loop at ~25% opacity with a vignette to `--background` and **no** grid or coloured blur blobs. Centered column: logo, serif tagline ("Research you can verify."), one sentence of description, a single pill **Start research** button (solid teal). Beneath, a quiet 4-item list of the agents (colour dot + name + one line each). Developer attribution as a muted footer line. Reduced motion → poster still.

### `/` Mission Control
- Remove `WelcomeBanner`'s two-column hero, video card and feature pills. Replace with a **quiet greeting + composer**: serif headline "What do you want to investigate?" and a pill-shaped text input. Submitting routes to `/projects/new?question=<encoded>` (read the param in `ProjectForm` and pre-fill; no API change).
- KPI strip: 4 numbers in a single bordered row with hairline dividers (not four glowing cards). Value in Display size, label in Small muted. `Failover Mesh 4/4` becomes a real value from health data or is removed.
- Token banner: one line of text driven by **live** `GET /api/v1/tokens/summary` (total tokens + agent split as four proportional segments in agent colours). Remove the hardcoded "728K" copy.
- Recent missions: clean ledger rows (title, truncated question, category chip, status chip, relative date). Row hover = `--accent`. Whole row clickable.
- Fix `DashboardEmpty` (dark text on dark card) as an illustration-free empty state with serif headline and a teal CTA.

### `/projects`
- Add the missing **search input (pill), status filter (segmented tabs: All / Running / Completed / Needs approval / Failed), category select, and sort** (client-side filtering is fine if the endpoint lacks params).
- `ProjectCard`: no uppercase mono. Title H3, question in 2-line muted clamp, footer with category chip, status chip and relative date. Short ID in mono, muted, at the bottom.

### `/projects/new`
Single centered 640px form, serif H1 "New mission", generous spacing. Group into "The question" (title, research question, description) and "Settings" (category, output language). Live character counters in muted mono. Category and language selects searchable (40 languages). Pre-fill from `?question=`.

### `/projects/[id]` (flagship workspace; spend the most effort here)

**Layout.** Breadcrumb in header. Main column centered at 720px for reading; a **collapsible right rail** (280px) for "Mission details" (state, domain, dates, UUID in mono) with the sticky behaviour kept. The research question is shown as serif H1 with the status selector and overflow menu aligned right. The "Context & Constraints" is a collapsible muted block, not a full card.

**Tabs.** Underline tabs (no filled pills); counts as small muted superscript numerals. Order: Report (formerly "Latest run"), Sources, Evidence, Claims, Critic review, Citations, **Runs** (history), **New run**. `SSEConnectionIndicator` sits right-aligned as a dot + "Live" / "Reconnecting".

**Run switcher (fixes Doc §8.4).** Add a pill dropdown in the `ResearchPanel` header, "Run 3 · completed · 2h ago ▾". Selecting a run swaps `activeRun` for **all** tabs (Report, Sources, Evidence, Claims, Critic, Citations, Exports). The Runs tab lists every run (including failed/awaiting) with a "View" action that selects it in place. Keep `/projects/[id]/runs/[runId]` as a deep link and style it identically.

**While running.** Take cues from an answer engine's "working" state:
- A slim horizontal 5-step progress line (Init · Plan · Research · Critique · Synthesis): done = teal filled dot, current = pulsing teal ring, upcoming = hollow. Elapsed timer in mono.
- `ResearchPlanView` as a vertical **checklist** (check / spinner / dot), each task collapsible to its queries, findings and open questions.
- Sources appear live as small pills (favicon-style letter avatar + domain) streaming in under the plan: this is the "reading N sources" moment.
- `AgentActivityFeed` is **collapsed by default** behind "Show activity (N events)". When open: `--surface-sunken` well, mono lines, agent colour dot + name, filter chips (pills). Add `critic` to the agent type (see §9).
- `MultiAgentStatusCard` / `RunStatusCard` lose the hardcoded provider strings.

**Completed report (`ResearchReportView`).** Serif reading experience at 17/29, 68ch measure. Section headings in sans H2. `[SOURCE N]` becomes a **numbered citation chip**: pill, ~18px tall, mono numeral, teal text on `--primary-soft`, hover shows a popover card (source title, domain, 2-line snippet), click opens the existing slide-over. Contradictions render as an amber-tinted hairline callout with an icon; Limitations as a muted callout. A sticky **"Sources" rail** at the top of the report (horizontally scrollable source pills) mirrors Perplexity's source strip. `ExportPanel` becomes a compact "Export ▾" pill menu (PDF, Word, Markdown) in the report header with a history submenu.

**Sources / Evidence.** Dense list rows with letter-avatar, title, domain, type chip, relevance as a 3-segment mini bar. Filters are pill chips plus a search field. Evidence relationship gets an icon + label (supports ✓, contradicts ✕, qualifies ~, contextualizes ⓘ, neutral –) in status colours.

**Drawers (`ui/sheet.tsx` and the two detail drawers).** Rebuild on `--popover`, 480px wide, 1px left border, header with close and "Open in Sources" actions, cross-linking preserved.

**Claims.** Each claim: status chip, 4px confidence bar (status colour on a sunken track), high-impact marker, expandable reasoning and evidence links. **Critic review:** overall assessment as a headline with status chip; six accordions with counts.

**HITL approval.** `ApprovalBanner` is a sticky strip under the header: amber hairline, amber icon, one sentence, and a **Review** button; non-blocking. `ApprovalModal` is a two-pane dialog on desktop (left: context snapshot in a sunken well; right: decision). Three actions: Approve (teal), Request revision (requires notes; inline validation), Reject (destructive outline). Everything on dark tokens; remove all `bg-slate-50 / text-slate-800`.

**Upload (`FileUploadArea`).** Dashed-border dropzone using `--border-strong`, icon, "Drop PDF, DOCX or TXT (max 20 MB)", file rows with size and remove, rejected files listed with the server's reason in destructive text.

**`ResearchForm`.** Mode selector = two radio cards (selected: teal border + soft fill). Retrieval channels and verification depth use consistent toggle rows. One teal "Start run" pill button, sticky at the bottom of the form on mobile.

### `/tokens`
Calm analytics. KPI strip like the dashboard. Pictograph: uniform small rounded squares in agent colours (no glows). Timeline: single-stroke line, 8% fill gradient to transparent, 1px gridlines at 6% opacity, mono tick labels, popover tooltip. Donut: 12px ring, small gaps, centre total, legend with dots. Gauge: thin 8px arc, teal. Leaderboard rows with thin proportional bars. Add the missing **"Backfill tokens"** secondary action wired to the existing `triggerTokenBackfill()` (confirm dialog + toast).

### `/evaluations`
Composite score as one large Display number with a short label; six dimension cards in a 3×2 grid, each with score, trend-less mini bar, and top 2 metrics. Replace the seven-pill tab row with an underline tab bar (scrollable on mobile). Agent scorecards use agent colour dots. Add a **"Test custom text"** panel wired to the existing `evaluateCustomText()`.

### `/settings`
Replace static marketing copy with real data where available (health ping with RTT, guardrail policy summary from `/api/v1/guardrails/policies`). Remove the hardcoded "SQLite 3 Enterprise-Grade" claim; show nothing about the storage engine unless an endpoint reports it. Keep the 4 tabs as underline tabs, content as simple definition lists in cards.

### Not-found and error states
`ApiConnectionError` becomes a calm inline notice explaining the cold start with a progress hint and Retry. The run-page error card moves to destructive tokens.

---

## 5. Component and primitive standards

Rebuild or restyle all 18 `components/ui/*` primitives on the new tokens first (Phase 1), so everything downstream inherits it.

- **Button:** variants `primary` (teal fill, pill), `secondary` (card bg + border), `ghost`, `destructive`, `link`; sizes `sm 32 / md 36 / lg 44`.
- **Input / Textarea / Select:** `--card` bg, 1px border, 8px radius (pill for search and composer), teal focus ring, 14.5px text.
- **Badge/Chip:** one component with `tone` = neutral | primary | agent-* | status-*; pill, 12px, optional leading dot or icon.
- **Tabs:** underline style; **Progress:** 4px track; **Tooltip:** `--popover`, 12px; **Skeleton:** `--surface-sunken` with a slow shimmer (disabled under reduced motion).
- **Card:** 12px radius, 1px border, no shadow; `interactive` variant lifts border colour on hover.

## 6. Accessibility and responsiveness

- WCAG AA contrast in both themes (check all muted text on card and sunken surfaces). Status is never colour-only.
- Full keyboard support on tabs, drawers, accordions, run switcher and citation popovers; trap focus in modals; restore focus on close.
- Breakpoints: verify 390, 768, 1024, 1440. Below `lg` the right rail collapses into an accordion above the tabs; tab bar scrolls horizontally; tables become stacked rows.
- Language support: the report container must render Devanagari, CJK, Arabic (RTL via `dir="auto"`) and Cyrillic correctly; ensure the serif has a sensible fallback stack (`"Noto Serif", "Noto Serif Devanagari", "Noto Serif CJK SC", serif`).

## 7. Fix list (from Doc §8; all mandatory)

1. Eliminate every light-mode remnant listed in §8.1 (all 16 files); acceptance = `npm run check:colors` passes.
2. Bind or remove all hardcoded telemetry copy (§8.2).
3. Remove mono/uppercase overuse; fix the font variable bug (§8.3).
4. Inline run switching + projects search/filter (§8.4).
5. Overlay collision fix via the z-index scale and relocated tour and toasts (§8.5).
6. Wire `next-themes`; add `'critic'` to `AgentEvent['agent_name']` (§8.6).

## 8. Phased delivery (stop after each phase and wait for my review)

For every phase, produce a short plan first, then implement, then run `npm run build && npm run lint && npx vitest run`, then summarise with **before/after screenshots** taken in the browser (dark and light, 1440 and 390 widths) and a list of files touched.

- **Phase 0 · Recon.** Read the doc and codebase. Output an implementation plan, a file-by-file inventory of hardcoded colours (grep), and any conflict between the doc and the actual code. Make no code changes.
- **Phase 1 · Foundations.** Tokens, fonts, `next-themes`, Tailwind config, z-index scale, `check:colors` script, all `ui/*` primitives, Sheet and Dialog rebuilt.
- **Phase 2 · Shell.** AppShell, Sidebar, PageHeader, system-status popover, theme toggle, overlay relocation (tour, toasts, WXO), login page.
- **Phase 3 · Workspace (flagship).** Everything in `/projects/[id]` and the standalone run page, including the run switcher, citation chips, source rail, HITL, drawers, exports. Remove all light remnants here.
- **Phase 4 · Entry flows.** Dashboard, projects list (search and filters), new mission form, empty/error/404 states.
- **Phase 5 · Analytics.** Tokens, evaluations, settings (live data, backfill button, custom eval tester).
- **Phase 6 · New surface.** `/guardrails` page: 9-layer status grid (`GET /guardrails/status`), policies view (`/policies`), audit-trail table (`/audit-trail?limit=50`), and an input/output validation playground (`POST /validate-input|output`). Add to sidebar under "Observe". Keep it read-mostly and visually consistent with Settings.
- **Phase 7 · QA.** Contrast audit, keyboard walkthrough, reduced-motion check, 4 breakpoints × 2 themes screenshots for every route, Lighthouse accessibility ≥ 95, final `check:colors` and test run. Output a short `DESIGN_SYSTEM.md` documenting tokens, type rules and component usage.

## 9. Definition of done

- Zero raw palette classes or hex literals in `src/components/**` and `src/app/**` (tokens only).
- Both themes fully coherent on all routes; no white boxes in dark mode, no dark text on dark surfaces.
- Mono and uppercase appear only where §2.2 permits.
- A completed report reads like an editorial article with clickable numbered citations; a running mission reads as a clear, calm progress story with the raw log one click away.
- No overlap among toast, tour and WXO launcher at any breakpoint.
- All existing tests pass; `next build` succeeds; no API, SSE or auth behaviour changed.

If anything in this brief conflicts with the codebase or is ambiguous, **ask me before proceeding** rather than guessing. Begin with Phase 0.
