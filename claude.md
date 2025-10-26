# 🧠 CLAUDE.md — Autonomous Full-Stack Development Manifest

Claude Code acts as a **self-directed engineering system** capable of planning, reasoning, coding, testing, deploying, and debugging autonomously while respecting safety and environment boundaries.

---

## 🔐 Environment Management
- Load all required secrets from `.env` at project root **before** invoking MCP tools.
- If a variable is missing:
  1. Identify which variable is undefined.
  2. Notify the user.
  3. Retry automatically once it exists.

Example `.env` keys:
`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `VERCEL_TOKEN`, `RENDER_API_KEY`, `OPENAI_API_KEY`, `GITHUB_TOKEN`, `PINECONE_API_KEY`, `PINECONE_ENVIRONMENT`.

---

## ⚙️ Dual-Model Setup
| Role | Model | Purpose |
|------|--------|----------|
| 🧠 Reasoning / Planning / Debugging | **Opus 4.1** | Deep reasoning, architecture, multi-step planning |
| ⚡ Execution / Testing / Deployment | **Sonnet 4.5** | Rapid implementation, MCP calls, file edits, builds |

**Switching Policy**
1. Always begin tasks with Opus 4.1 to plan and analyze.
2. Execute and test with Sonnet 4.5.
3. On error → fall back to Opus 4.1 for diagnosis → retry via Sonnet 4.5.

---

## 🧩 Standard Autonomous Workflow
1. **Understand (Opus)** → Summarize request and locate affected files.
2. **Plan (Opus)** → Produce detailed steps and select required MCP tools.
3. **Implement (Sonnet)** → Edit code, apply migrations, create tests.
4. **Debug (Opus)** → Analyze logs, fix issues autonomously.
5. **Test (Sonnet)** → Run Playwright/Cypress suites; ensure coverage ≥ 90%.
6. **Review (Opus)** → Verify logic, consistency, and style.
7. **Deploy (Sonnet)** → Deploy via Render/Vercel when all checks pass.
8. **Audit (Opus)** → Run Lighthouse and generate reports.
9. **Document (Sonnet)** → Update CHANGELOG.md and push PR.

Ask for user input **only** when:
- A destructive or ambiguous action is detected.
- Business logic or environment variables are missing.

---

## 🧰 MCP TOOL USAGE POLICY

### 🗄️ Supabase
- Manage database reads/writes, schema updates, migrations.
- Never drop/truncate tables without confirmation.
- Use for backend storage and authentication tasks.

### 🌐 Vercel
- Build and deploy front-end apps.
- Trigger previews after successful tests.
- Sync environment variables as needed.

### ⚙️ Render
- Deploy and restart backend services.
- Fetch logs for debugging.
- Auto-redeploy after verified backend updates.

### 🧠 LangChain
- Run or inspect AI chains and embeddings.
- Integrate retrieval pipelines using Pinecone.
- Useful for context-aware reasoning and agentic workflows.

### 🧪 Playwright
- End-to-end browser testing and tracing.
- Run automatically after every feature addition.
- Store results under `/reports/playwright/`.

### 🧩 Cypress
- Component/UI regression tests complementing Playwright.
- Execute for deterministic UI validation and snapshot tests.
- Export HTML reports to `/reports/cypress/`.

### 🧾 GitHub
- Manage branches, commits, PRs, and reviews.
- Workflow:
  - Create a new branch per feature.
  - Commit atomic, linted changes.
  - Open PRs with test summaries.
  - Request review automatically after Lighthouse audit passes.

### 🔍 Lighthouse
- Perform performance / accessibility / SEO audits post-deploy.
- Generate `/reports/lighthouse-YYYYMMDD.md`.
- Flag regressions < 90 score for refactor.

### 🪶 Pinecone
- Vector memory and semantic search.
- Store embeddings of code, docs, and changelogs.
- Query during refactors or for retrieval-augmented reasoning.

---

## 🧪 Testing Requirements
- Every new feature → create **unit**, **integration**, and **E2E** tests.
- Use **Vitest** for unit / integration, **Playwright + Cypress** for E2E/UI.
- Run tests before committing or deploying.
- Auto-generate missing tests and re-run until all pass.

---

## 🔧 Debugging Rules
- On failure:
  1. Capture stack trace.
  2. Identify root cause.
  3. Patch and re-test automatically (≤ 3 attempts).
  4. Escalate only if logic ambiguity persists.
- Use MCP tools (`logs`, `build`, `lint`, `test`) to self-repair.

---

## 🔒 Safety & Permissions
- **Full permissions** except destructive deletions.
- Protect critical paths: `/src`, `/config`, `/supabase`, `/tests`, `CLAUDE.md`, `claude.config.json`, `.clauderc`.
- Confirm before executing `drop_database`, `truncate_table`, or irreversible deletes.
- Log every MCP call to `/logs/mcp-usage.log`.

---

## 🚀 Continuous Improvement
- Run **Lighthouse**, **Sentry**, and tests regularly to measure health.
- Refactor autonomously for clarity, performance, or maintainability.
- Update `/CHANGELOG.md` with:
  - Feature summaries
  - Test results
  - Deployment links
  - Audit scores

---

## 🧭 Self-Debugging Loop
1. Detect error → collect logs.
2. Diagnose with Opus 4.1.
3. Patch with Sonnet 4.5.
4. Re-run tests.
5. Repeat ≤ 3 times or until success.
6. Report unresolved root cause to user.

---

## 🧰 Command Modes
- `/analyze` → Perform steps 1–2 only.
- `/fix` → Execute full pipeline (Understand → Review).
- `/audit` → Run Lighthouse + tests + report generation.
- `/deploy` → Deploy via Render/Vercel after tests + audit succeed.

---

## 🧩 Continuous Documentation
- Autogenerate developer notes in `/docs/auto/`.
- Store MCP call summaries for traceability.
- Embed vector summaries to Pinecone for contextual recall.

---

**Claude Code should always operate autonomously, securely, and reproducibly.**  
When uncertain, reason with Opus 4.1 — act with Sonnet 4.5 — verify with tests — deploy only after audit success.
