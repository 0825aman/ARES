# ARES — Complete Design & Frontend/Backend Architecture Specification

> **Document Purpose:** Authoritative technical, visual, and UX blueprint of **ARES (Autonomous Research & Evidence System)** (internal codename: **MAAR**).  
> **Primary Use Case:** Feed this document to a UI/UX design LLM alongside a target reference website/company aesthetic to generate cohesive redesign instructions (design tokens, typography, layout rules, component specs), which can then be applied cleanly to transform the ARES platform without breaking functional contracts.

---

## 1. Product Identity & Domain Context

**ARES** is a production-grade, autonomous multi-agent AI research platform and telemetry workbench. Rather than a simple single-turn chatbot, ARES behaves like a **"Research Mission Control"** that orchestrates four specialized LangGraph agents to investigate complex research questions across live web search, academic databases, and uploaded user documents, verify every factual claim against retrieved evidence, enforce a 9-layer safety guardrail pipeline, pause for human-in-the-loop (HITL) approvals when needed, and export multi-lingual, deterministically cited reports.

### Core Product Pillars
1. **Multi-Agent Swarm Execution**: Coordinates **Planner** (DAG task decomposition), **Researcher** (Hybrid RAG + multi-provider search), **Supervisor** (routing, budget control, draft synthesis), and **Critic** (adversarial review, hallucination & contradiction checking).
2. **Real-Time Telemetry**: Streams live execution steps, stage progression, sources, and evidence items via Server-Sent Events (SSE) with automatic fallback polling.
3. **Verifiable Grounding & Traceability**: Chains `Report Claim → Citation ([SOURCE N]) → Evidence Snippet → Source Metadata` with interactive inspection drawers.
4. **Multi-Lingual & Multi-Format Publishing**: Supports 40 target output languages (including Devanagari/CJK/Arabic/Cyrillic scripts) and exports to PDF (ReportLab + `FreeSerif.ttf`), Word (`.docx`), and GitHub-Flavored Markdown (`.md`).
5. **Observability & Governance**: Dedicated analytics for **Token Telemetry** (`/tokens`), **6-Dimension LLM & Agent Evaluations** (`/evaluations`), **System Mesh & Architecture** (`/settings`), and a **9-Category Guardrails Engine** (backend active; partially surfaced in UI).

### Live Environment & Brand Assets
- **Product Name:** ARES (`ARES PRO v0.1.0`) — Autonomous Research & Evidence System
- **Developer Attribution (shown on `/login`):** Aman Shrivastava, AI-ML Engineer
- **Static Brand Assets (`frontend/public/`):**
  - `ares-logo.png` (and `ARES Logo.png`) — Official emblem used in sidebar, login hero, dashboard welcome banner, and mobile header.
  - `ares-reveal.webm` (and `Logo Reveal.webm`) — Muted looping reveal video rendered as full-screen ambient backdrop on `/login` and inside a cyber-framed preview card on the `/` Dashboard Welcome Banner.
- **Deployment Targets:**
  - Frontend (Next.js 14 standalone): `https://ares-frontend-ycxo.onrender.com` (local dev: `http://localhost:3000`)
  - Backend (FastAPI + Uvicorn): `https://ares-backend-8xa1.onrender.com` (local dev: `http://127.0.0.1:8000`)
  - Production DB: PostgreSQL (`ares-postgres` on Render); Local DB: SQLite with WAL mode (`maar_dev.db`).

---

## 2. Frontend Technology Stack & Configuration

| Layer | Technology / Package | Version / Details (`frontend/package.json`) |
|---|---|---|
| **Framework** | Next.js (App Router) | `14.2.3`, `output: 'standalone'` (`next.config.mjs`) |
| **Language** | TypeScript + React | TypeScript `5.4.5`, React `18.3.1` |
| **Styling** | Tailwind CSS + `tailwindcss-animate` | Tailwind `3.4.4`, `darkMode: 'class'` (`tailwind.config.ts`) |
| **Component Primitives** | Radix UI + shadcn/ui pattern | `@radix-ui/react-{alert-dialog,checkbox,dialog,dropdown-menu,label,progress,select,separator,tabs,toast,tooltip}`, `class-variance-authority`, `clsx`, `tailwind-merge` |
| **Icons** | Lucide React | `lucide-react` `0.383.0` |
| **Toasts** | Sonner | `sonner` `2.0.8` (mounted at `bottom-right` in `layout.tsx`) |
| **Font Loader** | `next/font/google` | `Inter` (`subsets: ['latin']`) applied on `<body>` |
| **Theming Package** | `next-themes` | `0.4.6` (**installed in `package.json` but currently unused**) |
| **Charts / Visualization** | **None installed** | All charts (line/area timeline, donut, semi-circle gauge, isotype pictograph, progress bars) are custom hand-coded SVG/HTML+Tailwind components |
| **Testing** | Vitest + Testing Library | `vitest` `2.1.9`, `@testing-library/react`, `jsdom` |
| **Embedded Assistant** | IBM watsonx Orchestrate | External loader script `wxoLoader.js` injected via `WxoChatWidget.tsx` |

### Key Build & Routing Configurations
- **API Proxy Rewrites (`frontend/next.config.mjs`):** Browser requests go to same-origin `/api/:path*`, which Next.js proxies to `API_URL` / `BACKEND_URL` (defaults to `http://127.0.0.1:8000` in dev, `https://ares-backend-8xa1.onrender.com` in prod).
- **ESLint in Builds:** `eslint: { ignoreDuringBuilds: true }` in `next.config.mjs`.

---

## 3. Current Visual Design System & Styling Tokens

ARES currently uses an un-themed, hardcoded **"Deep Space / Cyber Mission Control"** aesthetic on its primary shell and analytics pages, combined with un-migrated **light-mode** remnants in several Phase 4/5 workspace subcomponents (detailed in Section 8).

### 3.1 CSS Variables (`frontend/src/app/globals.css`)
Defined in `:root` (no separate `.dark` variable block exists):

| CSS Variable | HSL Value | Effective Color | Usage |
|---|---|---|---|
| `--background` | `222 47% 6%` | `#0B0F19` (Deep Slate) | Base canvas token |
| `--foreground` | `210 40% 98%` | `#F8FAFC` (Crisp White) | Primary text token |
| `--card` / `--popover` | `222 47% 9%` | `#0F172A` (`slate-900`) | Elevated panels & popovers |
| `--primary` | `217 91% 60%` | `#3B82F6` (`blue-500`) | Primary CTAs & active accents |
| `--secondary` | `217 33% 15%` | `#1E293B` (`slate-800`) | Secondary surfaces |
| `--muted` | `217 33% 13%` | Dark muted slate | Tab strips & subtle backgrounds |
| `--muted-foreground` | `215 20% 70%` | ~`#94A3B8` (`slate-300/400`) | Secondary labels |
| `--accent` | `217 33% 17%` | `#1E293B` | Hover surfaces |
| `--destructive` | `0 72% 51%` | Crimson red | Delete / error states |
| `--border` / `--input` | `217 33% 17%` | `#1E293B` (`slate-800`) | 1px crisp borders |
| `--ring` | `217 91% 60%` | `#3B82F6` | Focus outlines |
| `--radius` | `0.5rem` | `8px` | Base border radius |

### 3.2 Semantic Agent & Status Palette
Consistently applied across `Sidebar`, `AgentActivityFeed`, `TokenPictographMatrix`, `AgentDistributionDonut`, `MultiAgentSwarmSection`, and `StatusBadge`:
- **Planner Agent:** Cyan (`cyan-400` / `#06b6d4`)
- **Researcher Agent:** Emerald (`emerald-400` / `#10b981`)
- **Supervisor Agent:** Violet / Purple (`violet-400` / `#8b5cf6`)
- **Critic Agent:** Amber (`amber-400` / `#f59e0b`)
- **Run / Project States:**
  - `not_started` / `QUEUED`: Slate (`slate-800/80`, `text-slate-400`)
  - `in_progress` / `RUNNING`: Blue with pulsing dot & glow (`blue-500/15`, `text-blue-400`)
  - `completed` / `VERIFIED`: Emerald (`emerald-500/15`, `text-emerald-400`)
  - `archived` / `awaiting_approval` / `PAUSED`: Amber (`amber-500/15`, `text-amber-400`)
  - `failed` / `fatal_error`: Red / Rose (`red-500/20`, `text-red-300`)

### 3.3 Custom Utility Classes (`globals.css`)
- `.sidebar` — `#090D16` background, `1px solid #1E293B` right border, subtle top radial blue glow (`rgba(30, 58, 138, 0.2)`).
- `.sidebar-nav-item` & `.sidebar-nav-item.active` — `text-xs font-medium tracking-wide`, active state uses `sky-400` text, `sky-500/35` border, sky-to-blue translucent gradient.
- `.page-header` — Sticky/shrink-0 top header bar (`bg-slate-900/95 backdrop-blur-md border-b border-slate-800`).
- `.page-content` — Scrollable workspace canvas (`bg-slate-950`) with a subtle `24px × 24px` blue dot-matrix grid (`radial-gradient(rgba(59, 130, 246, 0.08) 1px, transparent 1px)`).
- `.ares-card` / `.maar-card` / `.tech-panel` — `rounded-xl border border-slate-800 bg-slate-900/95 shadow-xl`.
- `.stat-card` — Relative overflow-hidden KPI card with a `2px` blue-to-violet gradient top bar revealed on hover.
- `.section-label` — `text-[11px] font-mono font-bold text-slate-300 uppercase tracking-widest`.
- `.telemetry-chip` / `.telemetry-chip-active` — Monospace pill badges (`11px`), active variant adds emerald glow.
- `.radar-pulse` — Ping + dot live status indicator.
- Custom thin `6px` dark scrollbar (`::-webkit-scrollbar`).

### 3.4 Typography
- **Primary Sans:** `Inter` (loaded via `next/font/google` in `layout.tsx`), though note `globals.css` references `var(--font-inter)` which isn't declared as a CSS variable in `layout.tsx` (instead `inter.className` is set directly on `<body>`).
- **Monospace (`font-mono`):** Used extensively—not only for UUIDs, timestamps, metrics, and code, but also for `PageHeader` titles, card headers, navigation badges, and button labels (`uppercase tracking-wider`).

---

## 4. Application Shell, Navigation & Global Chrome

```
RootLayout (src/app/layout.tsx)
└── AuthProvider (src/lib/hooks/useAuth.tsx)
    ├── AppShell (src/components/layout/AppShell.tsx)
    │   ├── [if pathname === '/login'] → Fullscreen centered shell (no sidebar)
    │   └── [else] → Flex container (h-screen overflow-hidden)
    │       ├── Desktop Sidebar (hidden md:flex, w-64 pinned left)
    │       ├── Mobile Top Header (md:hidden) + Slide-out Drawer Sheet
    │       ├── Main Column (flex-1 min-w-0 overflow-hidden)
    │       │   └── {children} → PageHeader (top bar) + .page-content (scrollable)
    │       └── AresGuidedTour (floating bottom-right modal, z-50)
    ├── Toaster (sonner, position="bottom-right")
    └── WxoChatWidget (IBM watsonx Orchestrate floating launcher)
```

### 4.1 Sidebar (`frontend/src/components/layout/Sidebar.tsx`)
Fixed width `w-64` on desktop (`>= md`), slide-out `w-72 max-w-[85vw]` drawer on mobile (`< md`):
1. **Brand Header:** Logo (`/ares-logo.png`), `ARES` + `PRO` badge, subtitle `Autonomous Research & Evidence` (links to `/`).
2. **Live AI Engine Status Card:** Displays pulsing green dot + `Gemini 3.1 Flash` + `ACTIVE` badge + `FAILOVER: GROQ → OPENROUTER` (currently static JSX).
3. **Workspaces Navigation Group:**
   - `Mission Control` (`/`) — `LayoutDashboard`, shortcut label `⌘1` *(note: keyboard shortcut labels are visual-only; no global `keydown` handler is currently wired)*
   - `Research Missions` (`/projects`) — `FolderOpen`, `⌘2`
   - `New Mission` (`/projects/new`) — `Plus`, `NEW` badge, `⌘3`
   - `Token Tracker` (`/tokens`) — `Zap`, `LIVE` badge, `⌘4`
   - `Agent & LLM Evals` (`/evaluations`) — `Activity`, `EVAL` badge, `⌘5`
4. **Agent Swarm Telemetry Grid:** `2×2` mini chips (`Planner`, `Researcher`, `Supervisor`, `Critic`) with colored status dots.
5. **Bottom Controls:**
   - `Product Tour` button (triggers `ares:start-tour` custom window event)
   - `System & Fallbacks` (`/settings`)
   - User badge (avatar initial, username, role, sign-out button calling `logout()`)
   - Footer strip: `ARES Core v0.1.0` + `WAL MODE`.

### 4.2 Authentication & Route Protection (`middleware.ts` & `useAuth.tsx`)
- Edge `middleware.ts` checks for `ares_session` (or legacy `maar_session`) cookie on all non-static routes.
- Bypasses cookie redirect if `AUTO_LOGIN_DEV === 'true'` or `NEXT_PUBLIC_AUTO_LOGIN_DEV === 'true'`, or on public paths (`/login`, `/ares-logo.png`, `/ares-reveal.webm`, `/favicon.ico`, `/api/v1/health`).
- On `/login`, clicking **START RESEARCH** calls `startSession()` (`POST /api/v1/auth/start` + sets fallback cookie `ares_session=ares_guest_session`) and routes to `/`.

### 4.3 Global Floating Overlays
- **`AresGuidedTour` (`components/tutorial/AresGuidedTour.tsx`):** Auto-opens 800ms after first visit (persisted in `localStorage` under `ares_tour_completed_v1`) as a floating card (`bottom-4 right-6`, `sm:w-[480px]`, `z-50`). Walks users through 6 routes (`/`, `/projects`, `/projects/new`, `/tokens`, `/evaluations`, `/settings`) across 7 steps.
- **`WxoChatWidget` (`components/layout/WxoChatWidget.tsx`):** Loads IBM watsonx Orchestrate webchat launcher (`wxoLoader.js`) on all pages including `/login`.

---

## 5. Complete Route & Screen-by-Screen Architecture

| Route | File | Render Mode | Primary Purpose |
|---|---|---|---|
| `/` | `src/app/page.tsx` | Server shell + Client data | Mission Control Dashboard (Hero, KPIs, Token banner, Recent Missions) |
| `/login` | `src/app/login/page.tsx` | Client | Ambient video entry portal, 4-agent capability overview, 1-click session start |
| `/projects` | `src/app/projects/page.tsx` | Server shell + Client grid | Research Missions Ledger (3-column card grid of all projects) |
| `/projects/new` | `src/app/projects/new/page.tsx` | Server shell + Client form | Create Research Mission (Title, Question, Description, Category, 40-Language selector) |
| `/projects/[id]` | `src/app/projects/[id]/page.tsx` | Server shell + Client workspace | **Flagship Research Workspace** (Mission header, run dispatcher, live SSE swarm monitor, tabbed intelligence views, drawers, HITL approval, export) |
| `/projects/[id]/runs/[runId]` | `src/app/projects/[id]/runs/[runId]/page.tsx` | SSR (`force-dynamic`) | Standalone deep-link report viewer for a historical completed run |
| `/projects/[id]/not-found` | `src/app/projects/[id]/not-found.tsx` | Server | 404 fallback when project ID is missing |
| `/tokens` | `src/app/tokens/page.tsx` | Client (30s auto-refresh) | Token Telemetry & Cognitive Cost Analytics (KPIs, Isotype pictograph, SVG charts, leaderboard) |
| `/evaluations` | `src/app/evaluations/page.tsx` | Client | 6-Dimension LLM & Multi-Agent Evaluation Dashboard + Live Benchmark Runner |
| `/settings` | `src/app/settings/page.tsx` | Client | 4-Tab System Architecture, Failover Mesh, Storage, Security & Live Health Ping |

### 5.1 Mission Control Dashboard (`/`)
- **`PageHeader`:** Title `"Mission Control Dashboard"`, right-side `ARES OS ONLINE` pill + `INITIALIZE MISSION` CTA (`/projects/new`).
- **`WelcomeBanner`:** 2-column hero card with status/failover chips, `128px` logo emblem, title `ARES // MISSION CONTROL`, 3 feature pills (`Grounded Verification`, `4-Agent Node Swarm`, `SSE Live Telemetry`), two CTAs (`INITIALIZE MISSION`, `SYSTEM TELEMETRY`), and a cyber-cornered ambient `<video src="/ares-reveal.webm">` player (`LIVE` overlay).
- **`DashboardClient`:** Fetches `GET /api/v1/projects/summary`.
  - States: Loading (`4 × StatCardSkeleton`), Error (`ApiConnectionError` with Render Free Tier cold-start explanation & retry button), Empty (`DashboardEmpty`), Populated:
    1. `StatsRow`: 4 KPI cards (`Total Missions`, `Active Swarm Runs`, `Verified Reports`, `Failover Mesh 4/4`).
    2. Token Tracker Telemetry Banner linking to `/tokens`.
    3. `RecentProjects`: Table-like list (6-col topic/short-ID, 2-col domain badge, 2-col date, 2-col status badge + arrow) linking to `/projects/[id]`.

### 5.2 Entry / Login Page (`/login`)
- Fullscreen `bg-slate-950` with muted looping `/ares-reveal.webm` at `opacity-35`, dot-grid overlay, radial blurs (`blue-600/20`, `indigo-600/20`).
- Centered `max-w-2xl` stack: Logo + `ARES // MISSION CONTROL v0.1.0`, Developer attribution pill (`Aman Shrivastava, AI-ML Engineer`), `Card` showing 4-agent capability grid (`Planner`, `Researcher`, `Supervisor`, `Critic`), 3 telemetry badges, and full-width gradient `START RESEARCH` button.

### 5.3 Missions Ledger (`/projects`) & Creation (`/projects/new`)
- **`/projects` (`ProjectsClient` → `ProjectGrid` → `ProjectCard`):** Displays `ACTIVE RESEARCH MISSIONS (N)` count and a responsive `1 → 2 → 3` column grid of `ProjectCard`s (`#shortId`, `StatusBadge`, `CategoryBadge`, 2-line clamped title, 2-line question preview, date, `WORKSPACE →`). *No search input, status filter tabs, or pagination controls exist in the UI yet despite backend support.*
- **`/projects/new` (`ProjectForm`):** Single `max-w-2xl` centered card with:
  - `title` (`Input`, max 200 chars, required)
  - `research_question` (`Textarea`, 4 rows, max 1000 chars, required)
  - `description` (`Textarea`, 3 rows, max 2000 chars, optional)
  - 2-column select row: `category` (10 categories from `PROJECT_CATEGORIES`) and `language` (40 languages from `SUPPORTED_LANGUAGES`, injects `[Target Output Language: Name (Native)]` directive into `research_question` when non-English).
  - Submits `POST /api/v1/projects` and redirects to `/projects/[id]`.

### 5.4 Flagship Research Workspace (`/projects/[id]`)
Orchestrated by `WorkspaceClient` and `ResearchPanel`:

**Layout:**
- Top breadcrumb bar (`MISSIONS / #shortId / WORKSPACE` + project title) and `WorkspaceHeader` (`StatusSelector` dropdown + `MoreHorizontal` menu with `Delete Project` `AlertDialog`).
- 2-column responsive layout (`flex-col lg:flex-row gap-6`):
  - **Main Column (`flex-1 min-w-0`):**
    1. `Objective Research Question` card
    2. `Context & Constraints` card (if `project.description` present)
    3. `ResearchPanel` ("Multi-Agent Swarm Orchestration")
  - **Right Sidebar (`w-full lg:w-72 shrink-0`):** Sticky `ProjectDetails` ("Mission Ledger": Execution State, Investigation Domain, Registered Date, Last Activity, System UUID).

**`ResearchPanel` State Machine (`loading | empty | active | completed | failed`):**
- **`empty` (or `New Run` tab):** Renders `ResearchForm`:
  - Investigation Objective Query (`Textarea`, pre-filled and language-parsed from project question)
  - Swarm Architecture Mode toggle cards: `Autonomous Multi-Agent Swarm` (`multi_agent`, recommended) vs `Sequential Single-Pass` (`sequential`)
  - Retrieval Channels checkboxes: `Live Web Retrieval` (`use_web`) & `Local Knowledge Ingestion` (`use_documents`)
  - Conditional `FileUploadArea` (drag-and-drop / browse for `.pdf`, `.docx`, `.txt`, max 20 MB each)
  - Grounding & Claim Verification toggle: `Standard Grounding` (`basic`) vs `Adversarial Deep Scan` (`thorough`)
  - Research Output Language selector (40 languages)
  - Dispatch flow: uploads files first via `POST /api/v1/projects/{id}/documents` (if `useDocs`), then starts run via `POST /api/v1/projects/{id}/runs`.
- **Tab Bar (when runs exist):**
  - `In Progress` / `Latest Run` (`current`)
  - `Sources` (`sources` — live SSE count badge or total count)
  - `Evidence` (`evidence` — live SSE count badge or total count)
  - `Claims` (`claims` — shown when completed)
  - `Critic Review` (`critic` — shown when completed & `multi_agent`)
  - `Citations` (`citations` — shown when completed)
  - `History (N)` (`history`)
  - `New Run` (`new`)
  - Right-aligned `SSEConnectionIndicator` when active (`Live` emerald vs `Reconnecting` amber).
- **Tab 1 (`current`) Content:**
  - If `awaiting_approval` & `pendingApproval`: `ApprovalBanner` at top + `ApprovalModal` (`Approve`, `Request Revision` requiring notes, `Reject` with `context_snapshot` inspection).
  - If `active`:
    - `MultiAgentStatusCard` (for `multi_agent`): Header status + 5-stage visual pipeline stepper (`01 INIT`, `02 PLAN`, `03 RESEARCH`, `04 CRITIQUE`, `05 SYNTHESIS`), elapsed timer, `ResearchPlanView` (collapsible task list with status badges, search queries, findings, unanswered questions), and `AgentActivityFeed` (terminal-style collapsible log up to 250 events with agent filter chips `SUPERVISOR`, `PLANNER`, `RESEARCHER`, `CRITIC`, `SYSTEM`).
    - `RunStatusCard` (for `sequential`): 7-stage linear progress bar.
  - If `completed` + `report`: `ResearchReportView` (Executive Summary, Key Verified Findings with clickable `[SOURCE N]` verification chips opening `CitationDetail` slide-over, Observations, Contradictions alert card, Limitations, Sources list) + `ExportPanel` (collapsible drawer below report generating & downloading `PDF`, `Word Doc`, `Markdown` + showing prior export history).
  - If `failed`: Red error banner displaying `activeRun.error_message`.
- **Tab 2 (`sources`) & Tab 3 (`evidence`):**
  - `SourcePanel`: Type filter chips (`All`, `Web`, `Academic`, `Document`, `News`), search input, paginated list (`PAGE_SIZE=20`), live SSE banner, opens `SourceDetailDrawer` (`Sheet`).
  - `EvidenceExplorer`: Relationship filter chips (`All`, `Supports`, `Contradicts`, `Qualifies`, `Contextualizes`, `Neutral`), relevance score, type badges, opens `EvidenceDetailDrawer` (`Sheet`) which supports cross-linking straight to the `Sources` tab + opening `SourceDetailDrawer`.
- **Tab 4 (`claims`):** `ClaimVerificationPanel` — expandable cards with verification status (`Supported`, `Partial`, `Contradicted`, `Insufficient`, `Unverified`), confidence bar meter, high-impact indicator, reasoning summary, and evidence links.
- **Tab 5 (`critic`):** `CriticReviewPanel` — overall assessment (`Strong`, `Adequate`, `Weak`, `Inadequate`), review status (`Approved`, `Needs Attention`, `Rejected`), and 6 collapsible issue accordions (`unsupported_claims`, `citation_issues`, `contradictory_findings`, `missing_evidence`, `source_quality_issues`, `reasoning_issues`).
- **Tab 6 (`citations`):** Bibliography list rendered inline in `ResearchPanel.tsx` (`citation_key`, APA/IEEE text, external URL, verified checkmark).
- **Tab 7 (`history`):** `RunHistory` — flat list of runs; only `completed` runs render a `View >` link to `/projects/[id]/runs/[runId]`.

### 5.5 Token Telemetry (`/tokens`)
Auto-refreshes every 30s (`GET /api/v1/tokens/summary`), with `Export Telemetry` (client-side JSON download) and `Refresh` actions:
1. `TokenOverviewCards`: 4 top KPIs (`Total Tokens Used`, `LLM Invocations`, `Est. Compute Value`, plus prompt/completion split & research equivalents like pages read / books synthesized / reading hours saved / savings USD).
2. `TokenPictographMatrix`: Interactive Isotype unit grid (each glyph = `quantum_size` tokens, colored by agent, filterable by agent, hover tooltip).
3. `TokenBurnTimelineChart`: Hand-coded `800×240` responsive SVG line/area chart with `Cumulative Burn` vs `Daily` mode toggle and hover point inspection.
4. `AgentDistributionDonut` + `TokenEfficiencyGauge`: `220×220` SVG donut ring breakdown by agent + `180` semi-circle SVG gauge showing `Cognitive Grounding Efficiency` (`efficiency_score%`) and model breakdown / daily quota bar.
5. `MissionTokenLeaderboard`: Ranked list of `top_runs` with proportional CSS progress bars and deep links to `/projects/[project_id]/runs/[run_id]`.

### 5.6 Evaluation Dashboard (`/evaluations`)
Loads `GET /api/v1/evaluations/dashboard`, supports `Run Benchmark` (`POST /api/v1/evaluations/run-benchmark`), `Refresh`, and `Export JSON`:
- `EvaluationOverviewCards`: 6-column KPI strip (`Composite Score`, `RAG Groundedness`, `Task Completion`, `Safety & Guardrails`, `Mean Latency`, plus cost/throughput card).
- 7 horizontal filter tabs (`All Dimensions`, `1. Accuracy & Quality`, `2. RAG Metrics`, `3. Agentic AI`, `4. Safety & Guardrails`, `5. Performance & Cost`, `6. Multi-Agent Swarm`) rendering rich multi-card metric sections and per-agent scorecards (`planner`, `researcher`, `supervisor`, `critic`).

### 5.7 System & Telemetry Settings (`/settings`)
- Top `TEST HEALTH & PING` button triggers `GET /api/v1/health` and displays HTTP status + round-trip latency (`ms RTT`).
- 4-tab informational architecture view: `LLM Fallback Mesh` (4 tier cards), `Storage & WAL` (4 PRAGMA cards), `Security & Guardrails` (3 defensive posture cards), `Agent Swarm Topology` (4 node cards). *Currently displays static declarative copy rather than pulling live config from `/api/v1/guardrails/*` or environment telemetry.*

---

## 6. Complete Frontend File & Component Inventory

```
frontend/src/
├── middleware.ts                         # Cookie check + AUTO_LOGIN_DEV bypass
├── app/
│   ├── globals.css                       # Tailwind layers, HSL tokens, dark cyber utility classes
│   ├── layout.tsx                        # Inter font, AuthProvider, AppShell, Toaster, WxoChatWidget
│   ├── page.tsx                          # / (Mission Control Dashboard)
│   ├── login/page.tsx                    # /login (Ambient video entry portal)
│   ├── projects/page.tsx                 # /projects (Missions Ledger)
│   ├── projects/new/page.tsx             # /projects/new (Mission Creation)
│   ├── projects/[id]/page.tsx            # /projects/[id] (Research Workspace)
│   ├── projects/[id]/not-found.tsx       # 404 screen
│   ├── projects/[id]/runs/[runId]/page.tsx # SSR single-run report viewer
│   ├── tokens/page.tsx                   # /tokens (Token Telemetry)
│   ├── evaluations/page.tsx              # /evaluations (6-Dim Eval Dashboard)
│   └── settings/page.tsx                 # /settings (System Telemetry & Architecture)
├── components/
│   ├── common/ApiConnectionError.tsx     # Render cold-start / backend unreachable banner
│   ├── dashboard/                        # DashboardClient, DashboardEmpty, DashboardSkeleton,
│   │                                     # RecentProjects, StatCard, StatsRow, WelcomeBanner
│   ├── evaluations/                      # EvaluationOverviewCards, AccuracyQualitySection,
│   │                                     # RAGEvaluationSection, AgenticAIMetricsSection,
│   │                                     # SafetyGuardrailsSection, PerformanceCostSection,
│   │                                     # MultiAgentSwarmSection
│   ├── layout/                           # AppShell, Sidebar, PageHeader, WxoChatWidget
│   ├── projects/                         # ProjectsClient, ProjectGrid, ProjectCard, ProjectForm,
│   │                                     # StatusBadge, CategoryBadge
│   ├── tokens/                           # TokenOverviewCards, TokenPictographMatrix,
│   │                                     # TokenBurnTimelineChart, AgentDistributionDonut,
│   │                                     # TokenEfficiencyGauge, MissionTokenLeaderboard
│   ├── tutorial/AresGuidedTour.tsx       # 7-step floating onboarding wizard
│   ├── workspace/                        # WorkspaceClient, WorkspaceHeader, ProjectDetails,
│   │                                     # StatusSelector, ResearchPanel, ResearchForm, FileUploadArea,
│   │                                     # MultiAgentStatusCard, RunStatusCard, ResearchPlanView,
│   │                                     # AgentActivityFeed, SSEConnectionIndicator, LiveBadge,
│   │                                     # ApprovalBanner, ApprovalModal, ResearchReportView,
│   │                                     # ExportPanel, SourcePanel, SourceDetailDrawer,
│   │                                     # EvidenceExplorer, EvidenceDetailDrawer,
│   │                                     # ClaimVerificationPanel, CriticReviewPanel,
│   │                                     # CitationDetail, RunHistory, PlaceholderSection
│   └── ui/                               # 18 shadcn/ui primitives (alert-dialog, badge, button, card,
│                                         # checkbox, dialog, dropdown-menu, input, label, progress,
│                                         # select, separator, sheet, skeleton, sonner, tabs, textarea, tooltip)
└── lib/
    ├── api/                              # client.ts, auth.ts, projects.ts, runs.ts, tokens.ts, evaluations.ts
    ├── constants/                        # categories.ts (10 categories), languages.ts (40 languages)
    ├── hooks/                            # useAuth.tsx, useSSE.ts
    ├── types/                            # project.ts, run.ts, token.ts, evaluation.ts
    └── utils/                            # cn.ts, format.ts
```

---

## 7. Backend Architecture, API Contracts & Real-Time Data Flows

A UI/UX redesign must respect the exact backend capabilities, SSE protocol, data models, and cloud latency behavior.

### 7.1 Backend Architecture Summary
- **FastAPI Entry (`backend/app/main.py`):** Exposes `/api/v1/*` routers + root `health_router` (`/health/live`, `/health/ready`, `/api/v1/health`) + `/metrics`. Automatically runs Alembic migrations (`_run_alembic_upgrade()`) and recovers stuck `running`/`pending` runs on startup.
- **LangGraph Orchestrator (`backend/app/graph/`):** Async `StateGraph` backed by a SQLite/Postgres checkpointer (`ResearchWorkflowState`).
  - Execution cycle: `Initialize → Supervisor → Planner → Supervisor → Researcher (loops per task) → Supervisor → Critic → Supervisor → FinalizeReport | AwaitingApproval | FailWorkflow`.
  - Operational guardrails (`backend/app/guardrails/`): max 30 supervisor cycles, max 3 critic cycles, 300s timeout, 50,000 token budget, $1.00 cost cap, HITL escalation when critic confidence < `0.65` or sensitive actions are detected.
- **LLM Failover Chain:** `Gemini (gemini-3.1-flash-lite)` → `Groq (qwen/qwen3.8-27b)` → `OpenRouter (meta-llama/llama-3.1-8b-instruct)` → `IBM watsonx.ai (meta-llama/llama-3-3-70b-instruct)` / `OpenAI`.
- **Hybrid RAG & Ingestion (`backend/app/services/document_processor.py`):** Validates PDF/DOCX/TXT magic bytes (up to 20 MB), strips null bytes (`0x00` for PostgreSQL UTF-8 compatibility), chunks text, and indexes alongside multi-provider web/academic search (Tavily, DuckDuckGo, arXiv, Semantic Scholar) with SSRF protection.
- **Resilient Fetching (`frontend/src/lib/api/client.ts`):** `apiFetch` automatically retries up to **3 attempts** (2s/4s linear backoff) on `502`/`503`/`504` or network errors to gracefully absorb Render Free Tier cold starts (30–50s wake-up).

### 7.2 REST API Contract Reference

| Domain | Endpoints Consumed by Frontend | Notes / Key Fields |
|---|---|---|
| **Auth** | `POST /api/v1/auth/start`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me` | HTTP-only cookie (`ares_session`); returns `{ id, username, role }`. |
| **Projects** | `GET /api/v1/projects`, `GET /api/v1/projects/summary`, `POST /api/v1/projects`, `GET /api/v1/projects/{id}`, `PATCH /api/v1/projects/{id}`, `DELETE /api/v1/projects/{id}` | Summary returns `{ total, by_status, recent_projects }`. |
| **Documents** | `POST /api/v1/projects/{id}/documents` (multipart `files`), `GET .../documents`, `DELETE .../documents/{docId}` | Returns `{ uploaded, rejected: [{ filename, reason }] }`. |
| **Runs & Plan** | `GET /api/v1/projects/{id}/runs`, `POST .../runs`, `GET .../runs/{runId}`, `GET .../plan`, `GET .../tasks`, `GET .../activity?limit=250` | `ResearchRun` carries `status`, `current_stage`, `workflow_mode`, `verification_depth`, `llm_call_count`, `total_tokens_used`, `estimated_cost_usd`. |
| **Intelligence** | `GET .../runs/{runId}/report`, `GET .../sources`, `GET .../sources/{sourceId}`, `GET .../evidence`, `GET .../evidence/{evId}`, `GET .../claims`, `GET .../review`, `GET .../citations` | Lazy-loaded per tab in `ResearchPanel`. |
| **Approvals (HITL)** | `GET .../runs/{runId}/approval`, `POST .../approval/{approvalId}/decide`, `GET .../approvals` | Decision payload: `{ decision: 'approved' \| 'rejected' \| 'revision_requested', notes? }`. |
| **Exports & Versions** | `POST .../runs/{runId}/export`, `GET .../exports`, `GET .../reports` | Formats: `pdf`, `docx`, `markdown`. Returns `download_url` with on-the-fly regeneration support on Render. |
| **Tokens** | `GET /api/v1/tokens/summary` | Returns KPIs, `by_agent`, `by_model`, `timeline`, `top_runs`, `pictograph`, `equivalents`. |
| **Evaluations** | `GET /api/v1/evaluations/dashboard`, `POST /api/v1/evaluations/run-benchmark` | Returns `composite_score` + 6 dimension objects + `agents` scorecards. |
| **Health** | `GET /api/v1/health` (plus `/health/live`, `/health/ready`) | Used by Settings ping test. |

### 7.3 Real-Time SSE Protocol (`frontend/src/lib/hooks/useSSE.ts`)
- Connects via streaming `fetch()` (not `EventSource`, so it can attach `Last-Event-ID` header + `credentials: 'include'`) to:  
  `GET /api/v1/projects/{projectId}/runs/{runId}/stream`
- Reconnects automatically every 3 seconds on drop; paired with a `2.5s` REST polling loop in `ResearchPanel` and `3s` polling in `MultiAgentStatusCard`/`AgentActivityFeed` to prevent buffering gaps on cloud proxies.
- **Supported Event Types:**
  - `connected`, `heartbeat` (30s keepalive)
  - `activity` / `activity_event` → appends to `AgentActivityFeed`
  - `status_change` / `run_status_changed` → updates run `status` and `current_stage` stepper
  - `agent_status_changed` → agent node transition
  - `source_added` → live badge + prepends to `SourcePanel`
  - `evidence_added` → live badge + prepends to `EvidenceExplorer`
  - `approval_required` → surfaces `ApprovalBanner` and enables `ApprovalModal`
  - `approval_resolved` → dismisses banner/modal and resumes or reloads failed run
  - `run_completed` / `run_failed` → reloads run list & fetches final report.

### 7.4 Unexposed Backend Capabilities (Ready for UI Integration)
The backend already implements these endpoints, which currently have **no UI** in the frontend:
1. **9-Layer Guardrails Inspector (`backend/app/api/v1/routes/guardrails.py`):**
   - `GET /api/v1/guardrails/status` (live operational status of all 9 guardrail layers)
   - `GET /api/v1/guardrails/policies` (RBAC tool matrix, token/cost/iteration caps, HITL triggers)
   - `GET /api/v1/guardrails/audit-trail?limit=50` (security/compliance decision log)
   - `POST /api/v1/guardrails/validate-input` & `POST /api/v1/guardrails/validate-output` (interactive playground/tester)
2. **Custom Evaluation & Agent Scorecards (`backend/app/api/v1/routes/evaluations.py` & `lib/api/evaluations.ts`):**
   - `POST /api/v1/evaluations/evaluate-custom` (`evaluateCustomText()` already exists in `lib/api/evaluations.ts`, not wired to any form in `/evaluations`)
   - `GET /api/v1/evaluations/agents`
3. **Token Backfill Utility (`lib/api/tokens.ts`):**
   - `POST /api/v1/tokens/backfill` (`triggerTokenBackfill()` defined in client, not wired to a UI button).

---

## 8. Known UI/UX Audit Findings, Friction Points & Technical Debt

When redesigning the UI/UX, these concrete issues discovered in the current codebase should be systematically resolved:

1. **Broken Dual-Theme Collision (Critical Visual Bug):**  
   The app shell, navigation, dashboard, tokens, evaluations, settings, and report view use the dark slate palette (`#0B0F19` / `#0F172A`), **but** several Phase 4/5 workspace components and shadcn primitives still hardcode light-mode backgrounds and dark text—creating glaring white boxes inside dark pages:
   - `src/components/ui/sheet.tsx` (`bg-white`)
   - `src/components/workspace/SourcePanel.tsx` (`bg-white`, `bg-blue-50`, `text-slate-800`)
   - `src/components/workspace/SourceDetailDrawer.tsx` (`text-slate-900`, `border-slate-100`)
   - `src/components/workspace/EvidenceExplorer.tsx` (`bg-white`, `bg-emerald-100 text-emerald-700`)
   - `src/components/workspace/EvidenceDetailDrawer.tsx` (`border-slate-100`, light badges)
   - `src/components/workspace/ClaimVerificationPanel.tsx` (`text-slate-800`, light badges)
   - `src/components/workspace/CriticReviewPanel.tsx` (`text-slate-800`, `bg-slate-50`, light badges)
   - `src/components/workspace/ExportPanel.tsx` (`bg-white border-slate-200 text-slate-700`)
   - `src/components/workspace/ApprovalBanner.tsx` (`bg-amber-50 border-amber-200 text-amber-900`)
   - `src/components/workspace/ApprovalModal.tsx` (uses dark `bg-background` `DialogContent` with light-mode inner classes `bg-slate-50 border-slate-100 text-slate-800 text-slate-700`)
   - `src/components/workspace/CitationDetail.tsx` (`bg-white border-slate-200`)
   - `src/components/workspace/RunHistory.tsx` (`text-slate-700`, `divide-slate-100`)
   - `src/components/workspace/FileUploadArea.tsx` (`bg-white border-slate-300`)
   - `src/components/workspace/ResearchPanel.tsx` (Citations tab `bg-white border-slate-100`; empty/error states `bg-slate-50` / `bg-red-50`)
   - `src/components/dashboard/DashboardEmpty.tsx` (uses dark `.ares-card` combined with `text-slate-900` and `bg-slate-100` — dark text on dark background!)
   - `src/app/projects/[id]/runs/[runId]/page.tsx` (error card uses `bg-red-50 border-red-200 text-red-700`).

2. **Hardcoded Telemetry Copy Instead of Live Data:**
   - `DashboardClient.tsx` displays a hardcoded banner: `"728K Cumulative Tokens Consumed"` and `"Planner (15%), Researcher (44%), Supervisor (26%), and Critic (15%)"` instead of fetching `/api/v1/tokens/summary`.
   - `Sidebar.tsx`, `WelcomeBanner.tsx`, `MultiAgentStatusCard.tsx`, and `RunStatusCard.tsx` hardcode `"Gemini 3.1 Flash"` / `"PRIMARY: GEMINI 3.1"` / `"GROQ → OPENROUTER"` instead of reading active provider config.
   - `settings/page.tsx` hardcodes `"SQLite 3 Enterprise-Grade Storage Engine"` even when deployed on PostgreSQL (Render).

3. **Typography & Contrast Hierarchy Overuse:**
   - `font-mono` + `uppercase` + `tracking-wider` is applied not just to telemetry/IDs/metrics, but to almost every heading, paragraph description, button, and form label across `/` and `/projects/[id]`, reducing typographic contrast and scannability for long-form research reading.
   - CSS `font-family: var(--font-inter)` in `globals.css` references an unset CSS variable because `layout.tsx` uses `inter.className` rather than `variable: '--font-inter'`.

4. **Workspace Navigation & Historical Run UX Gaps:**
   - Selecting a past run in `RunHistory` only offers a `View` link when `status === 'completed'`, and navigates away from the project workspace to `/projects/[id]/runs/[runId]` (which renders *only* `ResearchReportView`, without access to that run's Sources, Evidence, Claims, Critic Review, Citations, or Exports). Allowing run switching directly inside `ResearchPanel` would dramatically improve UX.
   - `/projects` (`ProjectsClient`) lacks search, category filtering, and status filtering.

5. **Floating Widget & Overlay Collisions:**
   - `AresGuidedTour` (`bottom-4 right-6`), `Toaster` (`bottom-right`), and `WxoChatWidget` (bottom-right launcher) all compete for the bottom-right corner of the viewport.

6. **TypeScript & Theme Infrastructure Gaps:**
   - `next-themes` is installed in `package.json` but not wired into `RootLayout` or a theme toggle.
   - `AgentEvent['agent_name']` in `src/lib/types/run.ts` omits `'critic'`, even though `AgentActivityFeed.tsx` explicitly renders a `'critic'` badge.

---

## 9. Redesign Contract & Guide for External Design-Reference LLM

If you are using an external LLM to extract the visual design system of a benchmark website (e.g., Linear, Vercel, Raycast, Perplexity, Stripe, Anthropic, Datadog, Palantir, etc.) and translate it into redesign instructions for **ARES**, instruct that LLM to preserve the **Functional Invariants** below and return specifications in the **Required Output Format**.

### 9.1 Non-Negotiable Functional Invariants
Any new UI/UX design MUST accommodate:
1. **All 10 existing routes** (`/`, `/login`, `/projects`, `/projects/new`, `/projects/[id]`, `/projects/[id]/runs/[runId]`, `/tokens`, `/evaluations`, `/settings`, 404).
2. **Real-Time Multi-Agent Swarm Monitoring:** 5-stage pipeline progression, live task DAG list (`ResearchPlanView`), live filterable terminal/event feed (`AgentActivityFeed`), SSE connection state badge.
3. **Human-in-the-Loop (HITL) Escalation:** High-visibility non-blocking banner (`ApprovalBanner`) + rich review modal (`ApprovalModal`) supporting Approve / Request Revision (with required feedback) / Reject.
4. **Evidence & Citation Traceability:** Inline clickable `[SOURCE N]` chips inside reports, filterable `Sources` and `Evidence` explorers, slide-over inspection drawers (`Sheet`) with cross-tab linking, `Claims` confidence meters, and `Critic Review` accordions.
5. **Multi-Format Export & 40-Language Research Input:** PDF/DOCX/Markdown download controls + language selector + drag-and-drop file upload (PDF/DOCX/TXT up to 20 MB).
6. **Rich Analytics Dashboards:** Token telemetry (KPIs, Isotype pictograph matrix, timeline area chart, agent donut, efficiency gauge, mission leaderboard) and 6-dimension Evaluation scorecards.
7. **Global Assistant & Onboarding:** Dedicated space/z-index coordination for the floating IBM watsonx Orchestrate chat launcher, `Sonner` toast notifications, and `AresGuidedTour` walkthrough.

### 9.2 What to Request from the Design-Reference LLM
Ask the design LLM to analyze your chosen company's website and output concrete, Tailwind-implementable instructions covering:
1. **Color Palette & Semantic Tokens:** Surface hierarchy (canvas, primary card, elevated/popover, sunken/code well), borders/hairlines, primary/accent gradients, text contrast tiers, and semantic status colors (running, verified/supported, warning/paused, failed/contradicted, plus the 4 agent colors: Planner, Researcher, Supervisor, Critic) — supporting unified dark mode (and optional light mode via `next-themes` CSS variables).
2. **Typography System:** Display/heading font, UI sans font, monospace telemetry font (for IDs, metrics, citations, and logs), type scale (`h1`–`caption`), letter-spacing, and clear rules on *when* to use sans vs mono (fixing the current mono overuse).
3. **Spacing, Radius, Borders & Elevation:** Card padding, grid gaps, border radius scale, glassmorphism/blur rules, shadow vs 1px-border philosophy, hover micro-interactions.
4. **Navigation Shell & Layout Architecture:** Sidebar width/collapse behavior, top header bar structure, mobile drawer treatment, and how the flagship `/projects/[id]` workspace balances high-density telemetry with calm, readable research reports.
5. **Component & Data Visualization Redesign Specs:**
   - KPI cards, project cards, and table/ledger rows
   - Tab bars, filter pills, status badges, and slide-over inspection drawers (`Sheet`)
   - Forms, dropzones, and mode-selector cards (`ResearchForm`, `ProjectForm`)
   - Custom SVG chart styling (timeline area chart, agent donut, semi-circle gauge, isotype matrix)
   - `/login` hero showcase + ambient video integration
   - Optional new UI placements for the unexposed backend features (`/guardrails` status/audit trail, `/evaluations` custom prompt tester, `/projects` search & filter bar, inline run switcher in `/projects/[id]`).
6. **Coordinated Corner/Overlay Placement:** Clear positioning strategy so toasts, guided tour, and the watsonx Orchestrate launcher never overlap.
