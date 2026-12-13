# ARES Design System

Design system tokens, typography rules, component standards, and accessibility invariants for the Autonomous Research & Evidence System (ARES) frontend.

---

## 1. Color Tokens & Themes

Defined as HSL triplets in [globals.css](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/app/globals.css) and mapped into Tailwind utilities in [tailwind.config.ts](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/tailwind.config.ts). Theme switching is managed by `next-themes` (`attribute="class"`, `defaultTheme="dark"`, `enableSystem`) in [layout.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/app/layout.tsx).

### Core Surfaces & Foregrounds

| Token | Light (`Paper`) | Dark (Default) | Usage |
| :--- | :--- | :--- | :--- |
| `--background` | `40 43% 97%` | `270 12% 6%` | Page & sidebar canvas |
| `--surface-sunken` | `40 28% 94%` | `260 13% 4%` | Recessed wells, input tracks, filter bars |
| `--card` | `0 0% 100%` | `264 11% 9%` | Primary cards, ledger panels, inputs |
| `--popover` / `--elevated` | `0 0% 100%` | `260 10% 12%` | Drawers, dialogs, dropdown menus, tooltips |
| `--border` | `41 26% 87%` | `260 10% 17%` | 1px structural hairlines & dividers |
| `--border-strong` | `41 19% 77%` | `260 10% 23%` | Hover borders, interactive card highlights |
| `--foreground` | `44 13% 14%` | `40 16% 92%` | Primary body text & headings |
| `--muted-foreground` | `42 6% 40%` | `263 5% 64%` | Secondary descriptions, timestamps, labels |
| `--subtle-foreground` | `41 7% 51%` | `260 4% 44%` | Tertiary metadata, placeholders, short IDs |
| `--primary` | `184 98% 22%` | `186 60% 49%` | Primary CTAs, active tabs, citation chips, links |
| `--destructive` | `356 68% 43%` | `356 68% 46%` | Destructive actions & validation failure states |

### Semantic Status & Agent Series Tokens

Status indicators must pair color with text or an icon (`Status is never color-only`):

- **Status (`status-*`):** `--status-running` (teal), `--status-verified` (green), `--status-paused` (amber — reserved exclusively for paused / awaiting approval / medium risk), `--status-failed` (red), `--status-neutral` (muted — used for queued & archived missions).
- **Agent Series (`agent-*`):** Mapped client-side by agent ID (`planner`, `researcher`, `supervisor`, `critic`) via [agentTokens.ts](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/lib/constants/agentTokens.ts), with a neutral `--muted-foreground` fallback for unknown IDs.
- **Model Token Ramp:** Computed by index from `--primary` and neutral tokens (`getModelRampStyle`), never reusing agent series colors.

### Enforced Color Guardrail

Raw Tailwind palette classes (`bg-white`, `slate-*`, `blue-*`, `emerald-*`, `amber-*`, `red-*`), hex literals, and raw `rgb()`/`hsl()` calls without `var(--...)` are forbidden across `src/components/**` and `src/app/**`. Run `npm run check:colors` ([check-colors.mjs](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/scripts/check-colors.mjs)) to verify `0` violations.

---

## 2. Typography Rules

Loaded via `next/font/google` in [layout.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/app/layout.tsx):

- **Sans UI (`--font-sans`):** `Hanken_Grotesk` — default font across navigation, forms, buttons, cards, labels, and tables.
- **Editorial Serif (`--font-serif`):** `Newsreader` (with fallback stack `"Noto Serif"`, `"Noto Serif Devanagari"`, `"Noto Serif CJK SC"`, `Georgia`, `serif`) — reserved for hero prompts, login tagline, empty/404 states, research question headers, and completed report prose (`17px/29px`, max measure `68ch`, `dir="auto"` for RTL script support).
- **Monospace (`--font-mono`):** `JetBrains_Mono` — strictly restricted to UUIDs/short IDs, token & character counters, latency metrics, code/endpoint paths, timestamps, and live agent log lines (`tabular-nums`).

**Case discipline:** Use sentence case by default. Avoid blanket `font-mono uppercase tracking-wider` styling; `uppercase tracking-[0.04em]` is allowed only for compact section/table header labels (`11px`).

---

## 3. Shape, Elevation & Overlay Z-Index Scale

- **Radii:** Controls `8px` (`rounded-lg`), cards `12px` (`rounded-xl`), chips/search/composer/pills `9999px` (`rounded-full`).
- **Elevation:** Borders first (`1px solid hsl(var(--border))`). Elevations (`--shadow-elevated`) are applied only on floating popovers, dialogs, dropdowns, and drawers (`Sheet`).
- **Z-Index Scale (`tailwind.config.ts`):**
  1. `wxo`: `40` (Watsonx Orchestrate floating launcher; hidden on `/login` and on mobile when drawers or tours are open)
  2. `tour`: `50` ([AresGuidedTour.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/tutorial/AresGuidedTour.tsx))
  3. `drawer`: `60` ([sheet.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/sheet.tsx), source/evidence/citation detail drawers)
  4. `modal`: `70` ([dialog.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/dialog.tsx), [alert-dialog.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/alert-dialog.tsx), [select.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/select.tsx), [SearchableSelect.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/projects/SearchableSelect.tsx))
  5. `toast`: `80` ([sonner.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/sonner.tsx), `position="top-right"`)

---

## 4. Motion & Accessibility

- **Timing:** `150ms ease-out` for hover/focus transitions; `200ms` for drawers and popovers.
- **Reduced Motion:** Under `@media (prefers-reduced-motion: reduce)` in [globals.css](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/app/globals.css), `.ares-skeleton`, `.radar-pulse`, `.animate-pulse`, `.animate-ping`, `.animate-bounce`, and `.animate-spin` animations are disabled and transition durations clamp to `0.01ms`. In [login/page.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/app/login/page.tsx), the ambient `/ares-reveal.webm` video automatically pauses/hides and renders the `/ares-logo.png` poster still.
- **Focus & Keyboard Navigation:** Every interactive control uses a `2px` `--ring` outline with `2px` offset (`focus-visible:ring-2`). Global navigation shortcuts `⌘1`–`⌘6` (`Ctrl+1`–`6`) route across Mission Control (`/`), Missions (`/projects`), Token usage (`/tokens`), Evaluations (`/evaluations`), Guardrails (`/guardrails`), and Settings (`/settings`).

---

## 5. Component Standards

All UI primitives live under `src/components/ui/`:

- **Button ([button.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/button.tsx)):** `primary` / `default` (pill teal CTA), `secondary` (card bg + border, 8px radius), `outline`, `ghost`, `destructive`, `link`; sizes `sm`, `md`, `lg`, `icon`.
- **Badge ([badge.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/badge.tsx)):** Semantic `tone` variants (`neutral`, `primary`, `agent-*`, `status-*`) with optional leading `dot`.
- **Tabs ([tabs.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/tabs.tsx)):** Border-bottom underline tabs supporting horizontal scrolling on mobile (`no-scrollbar`) and full keyboard arrow/focus support via Radix Tabs.
- **Card ([card.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/card.tsx)):** Flat `12px` bordered surface (`interactive` lifts border color on hover to `--border-strong`).
- **Progress ([progress.tsx](file:///c:/Users/Edunet%20Foundation/Desktop/IBM%20Bob%20Projects/maar/frontend/src/components/ui/progress.tsx)):** `4px` `--surface-sunken` track with configurable `indicatorClassName` for semantic verification scores.

---

## 6. Backend Follow-ups

Items identified during the redesign that remain deferred from the frontend scope to avoid changing backend contracts:

1. **Expose active provider and failover order via health or system-config endpoint:** `/api/v1/health` and `/api/v1/guardrails/policies` do not currently return the configured inference provider chain or storage engine internals. Frontend status popovers and `/settings` omit hardcoded model/provider lists until the backend exposes a live endpoint (conditionally wired via `failover_chain` on `/settings`).
2. **Stop shipping presentation colors in `/api/v1/tokens/summary`:** The API payload currently includes hex strings and Tailwind utility class names (`color`, `textColor`, `bgColor`, `borderColor`). Frontend components (`DashboardClient`, `TokenPictographMatrix`, `AgentDistributionDonut`, `TokenEfficiencyGauge`) intentionally ignore these presentation fields and resolve semantic theme tokens via `agent` ID instead.
