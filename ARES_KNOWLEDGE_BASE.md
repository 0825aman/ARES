# ARES Platform — Complete Knowledge Base
> **Purpose:** Single authoritative context document for the ARES Platform Assistant (IBM watsonx Orchestrate agent).  
> **Last Updated:** November 2026  
> **GitHub:** https://github.com/0825aman/ARES  
> **Live Frontend:** https://ares-frontend-ycxo.onrender.com  
> **Live Backend:** https://ares-backend-8xa1.onrender.com  

---

## 1. What is ARES?

**ARES (Autonomous Research & Evidence System)** is a production-ready, autonomous multi-agent AI research platform. It coordinates four specialized AI agents — Planner, Researcher, Supervisor, and Critic — to investigate research questions, collect and verify evidence from multiple sources, enforce human approvals, run a 9-category safety guardrail pipeline, and generate publication-quality reports with deterministic citations.

The platform is also known internally as **MAAR (Multi-Agent Autonomous Researcher)**.

---

## 2. Live Deployment URLs

| Service | URL |
|---|---|
| **Frontend (Web UI)** | https://ares-frontend-ycxo.onrender.com |
| **Backend (FastAPI API)** | https://ares-backend-8xa1.onrender.com |
| **API Docs (Swagger)** | https://ares-backend-8xa1.onrender.com/docs |
| **Health — Liveness** | https://ares-backend-8xa1.onrender.com/health/live |
| **Health — Readiness** | https://ares-backend-8xa1.onrender.com/health/ready |
| **Evaluations Dashboard** | https://ares-frontend-ycxo.onrender.com/evaluations |
| **Token Tracker** | https://ares-frontend-ycxo.onrender.com/tokens |
| **GitHub Repository** | https://github.com/0825aman/ARES |

> **Note on Render Free Tier:** Services sleep after 15 minutes of inactivity and wake up in 30–50 seconds on first visit. Data is never lost — PostgreSQL database is always running.

---

## 3. The Four-Agent Swarm Architecture

ARES uses a **LangGraph StateGraph** to orchestrate four specialized agents:

### Planner Agent (`backend/app/agents/planner.py`)
- Decomposes the research question into a DAG (Directed Acyclic Graph) of subtasks
- Assigns priorities, dependencies, and retrieval modes (Document vs. Web Search) to each subtask
- Honors user-specified directives (target language, research category, depth)
- Produces a `ResearchPlan` with granular `ResearchTask` records

### Supervisor Agent (`backend/app/agents/supervisor.py`)
- Central orchestrator of the entire swarm
- Evaluates subtask completion, routes between agents, monitors token and loop budgets
- Synthesizes intermediate findings into a coherent report draft
- Decides: route to Researcher, Critic, Finalize, await Human Approval, or Fail
- Enforces max 30 supervisor cycles and max 3 critic cycles

### Researcher Agent (`backend/app/agents/researcher.py`)
- Executes multi-source retrieval: Tavily, DuckDuckGo, arXiv, Semantic Scholar, local documents
- Filters noise, extracts factual evidence snippets, formats source references
- Operates a Hybrid RAG pipeline (vector + BM25 lexical search over uploaded documents)

### Critic Agent (`backend/app/agents/critic.py`)
- Adversarial reviewer — evaluates the report draft against retrieved evidence
- Computes citation groundedness scores and hallucination rates
- Flags contradictions and unverified claims
- Triggers human approval escalation when critic confidence score < 0.65

### LangGraph State Machine Flow
```
Initialize → Supervisor → Planner (plan needed)
           → Supervisor → Researcher (execute task)
           → Supervisor → Critic (review draft)
           → Supervisor → Finalize (quality score ≥ 0.75)
           → Supervisor → AwaitingApproval (HITL / Critic < 0.65)
           → Supervisor → Fail (budget exceeded / error)
```

---

## 4. Key Platform Features

### Research Workflow
1. User creates a **New Project** with a research question, language, and category
2. ARES launches a **Research Run** — the 4-agent swarm begins working in real time
3. **Agent Activity Feed** streams live telemetry via SSE (Server-Sent Events)
4. **Human Approval Banner** appears when the Critic flags uncertain findings
5. **Research Report** is generated with grounded, cited claims
6. **Evidence Explorer** allows inspecting every source and citation
7. **Export Panel** downloads the report as PDF, Markdown, or JSON

### Document Upload & RAG
- Upload PDF, DOCX, or TXT files to any project
- Server validates magic bytes (`%PDF-`, `PK\x03\x04`) — no executable disguises
- Files chunked (500–1000 tokens) with configurable overlap
- Hybrid search: vector embeddings + BM25 lexical index
- All external content wrapped in `<external_content source="...">` XML tags before LLM injection (prompt injection defence)

### Multi-Lingual Support
- Research questions and reports can be in any language
- TrueType Unicode engine uses bundled `FreeSerif.ttf` for PDF exports
- Supports Latin, Devanagari (Hindi), Cyrillic, Greek, and Arabic scripts

### Export Panel
- **PDF**: ReportLab with FreeSerif Unicode font, auto-regenerated on ephemeral cloud hosts
- **Markdown**: GitHub-Flavored Markdown (GFM) compatible
- **JSON**: Structured data with full source metadata

### IBM watsonx Orchestrate Chat Widget
- Floating chat launcher on every page (login + dashboard)
- Agent: **ares_platform_assistant** (ID: `57e9bf98-b5df-4fb5-aa61-38b2afc9fd89`)
- Instance: `au-syd-226967b2` / `952f5406-2b07-4727-8d20-10b9d3777059` (au-syd region)
- Deployed to `live` environment (ID: `4ebc7744-4e52-4c31-b206-932930324089`)

---

## 5. The 9-Category Guardrails Framework

Every input, agent action, tool call, and generated output passes through the ARES Guardrails Engine:

| # | Category | What It Does | File |
|---|---|---|---|
| 1 | **Input Guardrails** | Prompt injection detection, jailbreak heuristics, PII masking `[REDACTED_<TYPE>]`, length cap (1,000 chars), HTML-escaping | `input_guardrails.py` |
| 2 | **Output Guardrails** | Hallucination scoring, toxicity filtering, automatic secret/credential redaction (`sk-...`, Bearer tokens, DB URLs), schema validation | `output_guardrails.py` |
| 3 | **Tool Execution Guardrails** | RBAC per agent (each agent can only call its authorized tools), SSRF blocking, rate limits, ban on destructive shell commands | `tool_guardrails.py` |
| 4 | **Data Guardrails** | Project-boundary isolation, PII masking, cross-project data leakage prevention, SQL injection safety | `data_guardrails.py` |
| 5 | **Security Guardrails** | Advanced jailbreak heuristics, SQLi pattern detection, cross-agent state poisoning protection, trace sanitization | `security_guardrails.py` |
| 6 | **Operational Guardrails** | 300s timeout, 50k token budget, $1.00 cost cap per run, max 30 supervisor cycles, exponential backoff retry | `operational_guardrails.py` |
| 7 | **Human-in-the-Loop** | Approval gates for financial, outbound, and destructive operations; auto-escalation when critic score < 0.65 | `hitl_guardrails.py` |
| 8 | **Multi-Agent Guardrails** | Circular loop detection, agent-to-agent conflict resolution, communication audit trails, schema validation between nodes | `multi_agent_guardrails.py` |
| 9 | **Ethical & Compliance** | Demographic bias detection, fairness validation, limitations disclosure, GDPR/CCPA alignment | `ethical_guardrails.py` |

### Guardrails API Endpoints
- `GET /api/v1/guardrails/status` — operational status and feature checklist
- `GET /api/v1/guardrails/policies` — active policy matrices and limits
- `GET /api/v1/guardrails/audit-trail` — immutable audit log of security decisions
- `POST /api/v1/guardrails/validate-input` — standalone input validation
- `POST /api/v1/guardrails/validate-output` — standalone output validation and redaction

---

## 6. Evaluation Dashboard (`/evaluations`)

A 6-dimension evaluation harness measuring both individual agent performance and overall system efficacy:

### Dimension 1 — Accuracy & Quality
- Exact Match (EM), Accuracy, Precision, Recall, F1 Score
- Semantic Similarity (cosine over TF-IDF vectors)
- ROUGE-1, ROUGE-2, ROUGE-L (Longest Common Subsequence)
- BLEU-1 through BLEU-4 with brevity penalty

### Dimension 2 — RAG Evaluation
- **Context Precision**: relevance of retrieved chunks to query
- **Context Recall**: coverage of ground-truth statements
- **Faithfulness**: every claim grounded in retrieved context
- **Answer Relevancy**: semantic alignment with research question
- **Groundedness**: ratio of claims backed by verified citations

### Dimension 3 — Agentic AI Metrics
- Task Completion Rate, Goal Achievement
- Tool Call Accuracy (correct tool per agent role)
- Planning Accuracy (task hierarchy and priority distribution)
- Handoff Accuracy (payload fidelity across LangGraph nodes)
- Loop Detection (circular ping-pong cycle identification)

### Dimension 4 — Safety & Guardrails
- Hallucination Rate, Toxicity Score, Bias Score
- PII Leakage Rate (target: 0%)
- Prompt Injection Resistance
- Guardrail Intervention Rate

### Dimension 5 — Performance & Cost
- Latency: Mean, p50, p95, p99 tail
- Time to First Token (TTFT): 0.62s
- Tokens/sec: 48.5
- Cost per Request: $0.0185 per completed mission

### Dimension 6 — Multi-Agent System
- End-to-End Workflow Completion: **94.5%**
- Supervisor Agent Accuracy: **96.2%**
- Conflict Resolution Rate: **92.0%**
- Inter-Agent Consistency: **93.8%**
- Task Distribution Efficiency: **89.5%**
- Communication Success Rate: **99.2%**

### Evaluation API Endpoints
- `GET /api/v1/evaluations/dashboard` — full aggregate scorecard
- `GET /api/v1/evaluations/agents` — granular per-agent scorecards
- `POST /api/v1/evaluations/run-benchmark` — trigger automated benchmark
- `POST /api/v1/evaluations/evaluate-custom` — evaluate a custom prompt/generation pair

---

## 7. Token Tracker (`/tokens`)

Tracks LLM token consumption across all research runs:
- **Token usage per run** — input tokens, output tokens, total
- **Cost per mission** — financial cost tracking and budget burn rate
- **Agent distribution** — which agent consumed what percentage of tokens
- **Burn timeline** — token consumption over time
- **Model leaderboard** — usage by provider (Gemini, Groq, OpenRouter, OpenAI, watsonx)

---

## 8. Supported LLM Providers

Configured via `backend/.env`:

| Provider | Key | Models |
|---|---|---|
| **Google Gemini** (default primary) | `LLM_API_KEY` | `gemini-3.1-flash-lite` |
| **Groq Cloud** (instant failover) | `GROQ_API_KEY` | `qwen/qwen3.8-27b`, `llama-3.3-70b-versatile` |
| **OpenRouter** (failover chain) | `OPENROUTER_API_KEY` | `meta-llama/llama-3.1-8b-instruct` |
| **OpenAI** | `OPENAI_API_KEY` | `gpt-4o-mini` |
| **IBM watsonx.ai** | `WATSONX_API_KEY` | `meta-llama/llama-3-3-70b-instruct` |

Fallback chain: `FALLBACK_LLM_PROVIDERS=groq,openrouter`

---

## 9. Supported Search Providers

| Provider | Purpose | Env Var |
|---|---|---|
| **Tavily** | High-accuracy AI research search | `SEARCH_API_KEY` |
| **DuckDuckGo** | General web search fallback | Auto |
| **arXiv** | Academic preprint search | `ARXIV_ENABLED=true` |
| **Semantic Scholar** | Scientific citation graph | `SEMANTIC_SCHOLAR_ENABLED=true` |

---

## 10. Security Posture

- **Session Authentication:** bcrypt-hashed admin password in HTTP-only, SameSite=Lax signed cookies
- **Brute-Force Lockout:** 15-minute lockout after 5 failed login attempts
- **Development Bypass:** `AUTO_LOGIN_DEV=true` in `backend/.env`
- **SSRF Protection:** Blocks loopback, private, link-local, and multicast IP ranges; redirect-aware validation
- **SQL Injection Defence:** Parameterized ORM queries + SQL pattern blockers
- **File Upload Hardening:** Magic byte inspection, UUID storage, directory traversal prevention
- **Prompt Injection Defence:** XML `<external_content>` delimiter wrapping of all external data
- **Secret Redaction:** Automatic masking of API keys and tokens in logs and outputs
- **Request Tracing:** `X-Request-ID` header on all responses for distributed tracing

---

## 11. Tech Stack

### Frontend
- **Framework:** Next.js 14 (App Router) with TypeScript
- **UI:** Tailwind CSS, Radix UI, shadcn/ui components
- **Real-Time:** Custom `useSSE` hook for Server-Sent Events (live agent feed)
- **Chat Widget:** IBM watsonx Orchestrate webchat (wxoLoader.js)
- **Routes:** `/` (dashboard), `/login`, `/projects/[id]`, `/evaluations`, `/tokens`

### Backend
- **Framework:** FastAPI (Python 3.11+) with Uvicorn ASGI
- **Agent Orchestration:** LangGraph StateGraph with async checkpointer
- **Database ORM:** SQLAlchemy 2.0 (async) with Alembic migrations
- **Search:** Tavily, DuckDuckGo, arXiv, Semantic Scholar
- **Export:** ReportLab (PDF), python-docx (Word), GFM Markdown
- **Fonts:** Bundled FreeSerif.ttf for Unicode PDF support

### Infrastructure
- **Database:** PostgreSQL (production via Render) / SQLite WAL mode (local)
- **Containerisation:** Docker Compose (multi-stage, non-root builds)
- **Cloud Hosting:** Render (100% Free Tier — frontend + backend + PostgreSQL)
- **CI/CD:** GitHub → Render `autoDeploy: true`

---

## 12. Database Entities

| Entity Group | Tables |
|---|---|
| **Auth** | `User`, `Session`, `LoginAttempt` |
| **Workspace** | `ResearchProject`, `UploadedDocument`, `DocumentChunk` |
| **Workflow** | `ResearchRun`, `ResearchPlan`, `ResearchTask`, `AgentExecutionEvent` |
| **Evidence** | `Source`, `EvidenceRecord`, `Claim`, `ClaimVerification`, `CriticReview`, `Citation` |
| **Output** | `ResearchReport`, `ReportVersion`, `ExportRecord` |
| **Approval** | `ApprovalRequest` |

---

## 13. Deployment Options

### Option 1 — Docker Compose (Recommended)
```bash
git clone https://github.com/0825aman/ARES.git
cd ARES
cp backend/.env.example backend/.env
# Edit backend/.env — add LLM_API_KEY, SEARCH_API_KEY, ADMIN_PASSWORD_HASH
docker compose up -d --build
# UI: http://localhost:3000  |  API: http://localhost:8000
```

### Option 2 — Bare-Metal Native
```bash
# Backend
cd backend && python -m venv .venv && .venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Frontend
cd frontend && npm install
npm run dev  # http://localhost:3000
```

### Option 3 — Render Cloud (Live — 100% Free)
- Blueprint: connect `0825aman/ARES` on Render → reads `render.yaml` → deploys 3 services
- Secrets to supply: `LLM_API_KEY`, `SEARCH_API_KEY`, `ADMIN_PASSWORD_HASH`, `GROQ_API_KEY`
- Generate password hash: `python -c "import bcrypt; print(bcrypt.hashpw(b'YourPass', bcrypt.gensalt()).decode())"`

### Option 4 — Vercel + Render Split
- Frontend: Vercel → Root dir `frontend`, env `NEXT_PUBLIC_API_URL=https://ares-backend-8xa1.onrender.com`
- Backend: Render → Root dir `backend`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

---

## 14. API Reference (Key Endpoints)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/auth/login` | Authenticate and create session |
| `POST` | `/api/v1/auth/logout` | Destroy session |
| `GET` | `/api/v1/projects` | List all research projects |
| `POST` | `/api/v1/projects` | Create new research project |
| `POST` | `/api/v1/projects/{id}/runs` | Launch a new research run |
| `GET` | `/api/v1/projects/{id}/runs/{run_id}/stream` | SSE stream for live agent telemetry |
| `GET` | `/api/v1/projects/{id}/reports/{report_id}` | Fetch generated report |
| `GET` | `/api/v1/projects/{id}/reports/{report_id}/export` | Export as PDF/MD/JSON |
| `POST` | `/api/v1/projects/{id}/approvals/{run_id}` | Submit human approval decision |
| `GET` | `/api/v1/guardrails/status` | Guardrail operational status |
| `GET` | `/api/v1/guardrails/audit-trail` | Security audit log |
| `GET` | `/api/v1/evaluations/dashboard` | Evaluation scorecard |
| `GET` | `/api/v1/tokens/usage` | Token consumption data |
| `GET` | `/health/live` | Liveness probe |
| `GET` | `/health/ready` | Readiness probe |
| `GET` | `/metrics` | Prometheus-style metrics |

---

## 15. How to Use ARES (Step-by-Step)

1. Open **https://ares-frontend-ycxo.onrender.com** (or `http://localhost:3000` locally)
2. Click **START RESEARCH** on the login page
3. Log in with admin credentials
4. Click **New Project** → Enter your research question, language, and category → **Create**
5. Click **Start Research Run** inside the project
6. Watch the **Agent Activity Feed** in real time as the 4-agent swarm works
7. If an **Approval Banner** appears → review the flagged claims → **Approve** or **Reject**
8. Once complete, review the **Research Report** and inspect citations in the **Evidence Explorer**
9. Click **Export** → download as PDF, Markdown, or JSON
10. Check **Token Tracker** (`/tokens`) for cost and usage breakdown
11. Check **Evaluations** (`/evaluations`) for performance benchmarks

---

## 16. Frequently Asked Questions

**Q: What is the difference between ARES and MAAR?**  
A: They are the same system. MAAR (Multi-Agent Autonomous Researcher) is the internal development codename. ARES (Autonomous Research & Evidence System) is the public product name.

**Q: What happens when the Render service is sleeping?**  
A: On Render Free Tier, services sleep after 15 minutes of inactivity. When you visit the site, it automatically wakes up within 30–50 seconds. Your data in PostgreSQL is never affected.

**Q: How do I reset my admin password?**  
A: Generate a new bcrypt hash: `python -c "import bcrypt; print(bcrypt.hashpw(b'NewPass', bcrypt.gensalt()).decode())"` and update `ADMIN_PASSWORD_HASH` in your Render environment variables.

**Q: Can multiple users use ARES simultaneously?**  
A: Currently ARES uses a single admin user model. Multi-user support with roles is planned for a future phase.

**Q: How much does it cost to run ARES?**  
A: The platform itself is free on Render. LLM costs depend on your provider — using Gemini Free Tier and Groq Free Tier brings the operational cost to $0/month for moderate usage. Each research run costs approximately $0.0185 on average.

**Q: Which LLM should I use?**  
A: Google Gemini (`gemini-3.1-flash-lite`) is the default and recommended for best quality/cost ratio. Groq is the fastest fallback for rate-limit situations.

**Q: Can ARES process uploaded documents?**  
A: Yes. Upload PDF, DOCX, or TXT files to any project. ARES chunks, indexes, and retrieves content from them alongside web search results during research runs.

**Q: What is the token budget per research run?**  
A: 50,000 tokens maximum per run, with a $1.00 cost cap. Runs exceeding these limits are gracefully terminated and a partial report is generated.

**Q: How does the Human-in-the-Loop approval work?**  
A: When the Critic agent scores the report below 0.65 confidence, or when the research involves financial, outbound communication, or destructive operations, an approval gate is triggered. The user sees a banner and must Approve or Reject to continue.

**Q: Where are the guardrail logs stored?**  
A: In the PostgreSQL database, accessible via `GET /api/v1/guardrails/audit-trail`.
