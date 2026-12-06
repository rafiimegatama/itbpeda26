# CLAUDE.md — IT Business Partner Workspace

Permanent project instruction file. Read this first when working in this repository.

---

## 1. Project Overview
**IT Business Partner Workspace — Enterprise Project Intelligence Platform.** A centralized command center for managing a portfolio of enterprise projects: portfolio management, project execution, stakeholder coordination, progress monitoring, decision-making, architecture landscape, and management reporting.

Manages four projects: **Master Data Management (MDM)**, **New Data Lakehouse (NDL)**, **AI Product Line (AIPL)**, **Mandiri Melesat (MM)**.
AI Product Line has **exactly 33 initiatives**, IDs `AIPL-001`..`AIPL-033` — names/descriptions are **placeholders** until real data is supplied (never invented).

Full specs live in `docs/` (charter, requirements, workflows, IA, solution architecture, data model, ERD, security, approval policy, UI/UX, screen catalog, roadmap, DoD, change control).

---

## 2. Architecture Decisions
- **Framework:** Next.js (App Router) + React + TypeScript — one codebase for UI + API.
- **Styling:** Tailwind CSS + shadcn/ui; dark enterprise command-center theme.
- **Charts:** Recharts. **Architecture maps:** React Flow via a SINGLE reusable `ArchitectureMapEngine(scopeType, scopeId)` for all 38 map views (4 project + 33 initiative + 1 consolidated). Never build per-scope map components.
- **Validation:** Zod at every API boundary (type-safe).
- **ORM/DB:** Prisma + SQLite (dev), portable to PostgreSQL (prod) — schema avoids SQLite-only features.
- **PDF text extraction:** `pdfjs-dist` (per-page, page refs). **PDF export:** `pdf-lib` (selectable-text tables; maps exported as PNG). **PPTX:** PptxGenJS (native editable objects, never images). **Excel:** SheetJS/exceljs. **Architecture maps:** `@xyflow/react` (React Flow), client-only.
- **Auth:** Auth.js (credentials now, SSO/Entra later). **File storage:** local `uploads/` behind a storage abstraction.
- Any technology change requires a Change Control entry (reason + impact) — see `docs/CHANGE_CONTROL.md`.

---

## 3. Folder Structure (planned — created from Phase 1/Step 7)
```
/app                 Next.js routes (App Router)
/components          shared UI (TaskTable, DiffView, ArchitectureMapEngine, ...)
/components/ui       shadcn primitives
/lib/services        domain services (project, task, approval, audit, document, architecture, ...)
/lib/domain          pure, testable rules (architecture.ts, architecture-csv.ts)
/lib/validation      Zod schemas
/lib/server          server helpers (action-result runAction)
/lib/db              Prisma client
/app/actions         server actions (workspace, ingest, approvals, architecture)
/prisma              schema.prisma + migrations + seed
/uploads             local file storage (git-ignored)
/docs                all project documentation
/tests               unit / integration
```

---

## 4. Coding Conventions
- TypeScript strict; no `any` in public interfaces.
- Services return DTOs; never expose raw Prisma models or secrets to the client.
- Zod-validate all external input.
- String enums (portable across SQLite/Postgres).
- Match surrounding code style; small, focused modules.
- Comments only where intent is non-obvious.

---

## 5. Data Governance Rules (always enforce)
- No invented project/initiative/stakeholder/decision/architecture data — placeholders only, clearly labeled.
- Every AIPL initiative belongs to the AIPL project; exactly 33, unique IDs.
- Every externally sourced update retains its source (PDF document + page when available / WhatsApp rawText / Excel file).
- Core entities are relational — no single JSON blob replacing them (JSON only for snapshots/intake buffers/map positions).
- Demo/sample data is always labeled and never presented as real progress.
- Confidence vocabulary: `Confirmed` / `Assumption` / `Placeholder` (data quality) is orthogonal to workflow state `Proposed` / `Applied` / `Rejected`.

---

## 6. Approval Rules (controlled autonomy)
- **LOW** (extract, parse, draft, classify, propose): auto-runs but output is a proposal — never commits to approved data.
- **MEDIUM** (task status, milestone date, progress, health, architecture edits, RAID/decision edits, Excel import): requires review; auto-apply only if policy explicitly enables it.
- **HIGH** (delete data, overwrite approved/baseline, change ownership/PIC, publish/distribute reports, change credentials/permissions, change approval policy): ALWAYS explicit human approval; never auto-applied.
- Every applied MEDIUM/HIGH change writes an immutable audit entry.
- **Never report a proposed/pending action as completed.**
- Never claim an external integration is connected unless actually tested with valid credentials; no simulated sync.

---

## 7. Current Status
- **Current phase:** Phase 4 — Architecture Workspace (EDA Map) **COMPLETE**, plus an EDA-Map **refinement pass** (CR-002): consultant-grade radial rendering, drawable/typed edges, server KPIs, A3 PDF. Branch `feat/eda-map-refine`.
- **Next step:** per the original roadmap — Phase 5 Management Reporting (editable PPTX + PDF) or Phase 6 Integration & Hardening. Awaiting user direction.
- **Current version:** `0.4.2`.
- **Migrations:** now via `prisma migrate dev` (baseline `init_eda_architecture`). Dev run: `npm install` → `npx prisma migrate dev` (or `migrate deploy`) → `npm run db:seed` → `npm run dev`.
- **Toolchain:** Node v24.14.0, npm 11.9.0. Next.js 14.2.35, React 18.3, Prisma 5.22 + SQLite, pdfjs-dist 4, @xyflow/react 12 (client-only); pdf-lib (dev; → deps in Stage 5).
- **EDA Map decisions (CR-001):** Branch Performance=MM; change filled PIC/target/criticality=confirm+reason (no Approval Queue); UI English; budget in-app; light mode whole-app (Stage 6); PDF=pdf-lib text tables + map PNG. Position move = no audit. All EDA rules are pure fns in `lib/domain/architecture.ts`.

---

## 8. Known Limitations (current)
- Real initiative names/descriptions, stakeholders, and architecture details not yet provided — placeholders in use ("Awaiting data").
- Extraction is a deterministic keyword heuristic (no LLM, no invention) — limited recall by design; all candidates are human-reviewed. Smarter extractor is a future enhancement.
- No OCR for scanned/image-only PDFs (no text yielded; status surfaces this).
- **Authentication now real** (0.4.2): credentials login (username + scrypt-hashed password), HMAC signed-cookie sessions, middleware route guard, 4 seeded users. BUT all users share one role (`IT_BUSINESS_PARTNER`) — per-role RBAC (viewer read-only etc.) is still **not** differentiated/enforced; the RBAC matrix remains future work. `getCurrentUser` falls back to the seeded operator outside a request scope (tests).
- Architecture Workspace (EDA Map): **complete + refined (CR-002)** — map engine+CRUD, CSV import/export, KPI/filters/search/views/impact, portfolio deps + history + SteerCo report + PNG/PDF export, budget + capacity, whole-app light mode. Refinement added collision-free radial, custom curved edges, pill-card nodes, drawable/typed links (dependency/association/blocked), node progress, server-side KPIs, A3 consultant PDF, presentation mode. The map canvas is now **theme-aware** (follows light/dark); PDF/PNG export forces a print-ready light capture regardless of UI theme. "PDF of all projects" (consolidated) still deferred. Interactive bits (React Flow drag/zoom, connect-mode link drawing, context menu, import dialog, map PNG/PDF capture, fullscreen present, light-flip capture) are **browser-only and not covered by the headless test suite** — verified via build + SSR + the pure layout/CSV/KPI/PDF-bytes unit tests. Visual before/after captured as a static artifact rendered from the live `computeLayout` output (not an interactive-canvas screenshot).
- Original roadmap Phase 5 (Management Reporting / PPTX) and Phase 6 (Integration & Hardening) not implemented. Auth/RBAC still single-operator (Phase 6). Invalid `/architecture/[code]` & `/projects/[code]` return the 404 page with HTTP 200 (Next quirk) — Phase 6.
- Invalid `/projects/[code]` URLs render the 404 page but return HTTP 200 (Next `notFound()`/dynamic quirk) — Phase 6 hardening.
- `dev.db` holds append-only audit entries created during verification; pristine reset via `npm run prisma:push -- --force-reset && npm run db:seed`.
- `npm audit` flags transitive (mostly dev/build) dependency vulns; Next.js patched to 14.2.35; full remediation in Phase 6.
- SharePoint/Microsoft Graph and n8n are future/optional; not implemented.
- Running on Windows filesystem via WSL2 — `npm install` is slow but functional.

---

## 9. Riwayat Perubahan (Change History)
| Versi | Tanggal | Perubahan |
|-------|---------|-----------|
| 0.1.0-planning | 2026-12-05 | Step 1 — workspace inventory (clean workspace confirmed). |
| 0.1.0-planning | 2026-12-05 | Step 2 — project charter, requirements, traceability matrix. |
| 0.1.0-planning | 2026-12-05 | Step 3 — user workflows + information architecture. |
| 0.1.0-planning | 2026-12-05 | Step 4 — solution architecture, data model (23 entities), ERD, security, approval policy. |
| 0.1.0-planning | 2026-12-05 | Step 5 — UI/UX specification (design system + 19 screens) + screen catalog. |
| 0.1.0-planning | 2026-12-05 | Step 5 validation — added component-reuse policy, single ArchitectureMapEngine mandate, provenance vocabulary, KPI definitions, state-coverage matrix; relaxed ExtractedInformation.pageNumber to nullable. |
| 0.1.0-planning | 2026-12-05 | Step 6 — implementation roadmap (6 phases), Definition of Done, change control; this CLAUDE.md created as permanent project instruction. |
| 0.1.0 | 2026-12-05 | Step 7 — application scaffold: Next.js 14.2.35 + TS + Tailwind + Prisma/SQLite + Vitest; app shell, 14 routes, theme tokens, error/logging. Build + runtime + tests verified green. Next upgraded 14.2.15→14.2.35 (security patch). |
| 0.1.0 | 2026-12-05 | Step 8 — Phase 1: full Prisma domain schema (23 entities, string enums); idempotent seed of 4 projects + exactly 33 AIPL initiatives (AIPL-001..033, placeholder names); portfolio + project services; live Executive Dashboard, Portfolio list, Projects grid, Project Overview (AIPL 33-initiative grid). DB integrity + build + tests verified. |
| 0.2.0 | 2026-12-05 | Step 9 — Phase 2: audit + governance services (risk guards, operator actor); CRUD services + server actions for tasks, milestones, RAID, decisions, stakeholders/assignments, task dependencies, project health; Project Detail Workspace (6 tabs) + reusable panels reused by global module pages; basic Audit Trail view. 8/8 tests incl. governance (confirm-required for referenced delete / baseline edit / PIC change). Build + runtime verified. |
| 0.3.0 | 2026-12-05 | Step 10 — Phase 3: PDF upload+extraction (pdfjs-dist, per-page refs; replaced too-old pdf-parse), deterministic extraction heuristic, WhatsApp paste parser, proposed-change pipeline + Approval Queue (apply/reject/edit, audit+sourceRef, HIGH-confirm), Audit Trail view, live approvals badge. 14/14 tests incl. real PDF extract + proposal-not-applied-until-approved. Build + runtime verified. Added pdfjs-dist; dev dep pdf-lib. |
| 0.4.0-phase4.1 | 2026-12-05 | CR-001 approved. Phase 4 Stage 1 (EDA Map backend): adopted `prisma migrate dev` (baseline `init_eda_architecture`); schema +ArchitectureNode(parentId/status/criticality/owner/target/baseline/isPinned), relationship unique, RaidItem(archNodeId/mitigation), new ProjectBudget; pure domain (`lib/domain/architecture*.ts`) + service + Zod + actions; governance ReasonRequired/EditConflict; transactional CSV import. 35/35 tests (21 new), typecheck/lint/build green. No UI yet. |
| 0.4.0-phase4.2 | 2026-12-05 | Phase 4 Stage 2 (EDA Map engine + UI): `@xyflow/react@12` (client-only via next/dynamic); single `ArchitectureMapEngine` (tree+radial, zoom/pan/fit/minimap, collapse/expand, a11y nodes); node CRUD + detail panel (reparent/criticality/status/PIC/target/notes/deps/RAID) with reason+confirm; drag reparent/move; undo; `/architecture` portfolio index + `/architecture/[projectCode]` map; nav "Enterprise Data Map". Typecheck/lint/35 tests/build green; pages 200; data-path e2e verified. |
| 0.4.0-phase4.3 | 2026-12-06 | Phase 4 Stage 3 (CSV import/export): `ImportDialog` (template/fill/file/paste, merge-replace, debounced preview, unresolved-PIC create, Apply with HIGH-confirm) + formula-safe CSV export via toolbar. 37/37 tests (2 new: export + confirmed-replace transactional); import→export round-trip e2e; typecheck/lint/build green. PNG/PDF export deferred to Stage 5. |
| 0.4.0-phase4.4 | 2026-12-06 | Phase 4 Stage 4 (KPI/filters/search/views/impact): `ArchitectureWorkspace` (clickable KPI strip, criticality/status filters, needs-action alert, cross-project search, view switcher); List/Matrix/Roadmap/RAID views; impact-analysis highlight (cross-project cycle-safe) + filter dimming on map; `listGlobalNodeIndex` service. 37/37 tests; SSR KPI + portfolio RAG verified with seeded data; typecheck/lint/build green. |
| 0.4.0-phase4.5 | 2026-12-06 | Phase 4 Stage 5 (portfolio/history/report/export): portfolio cross-project dependency add/remove (`PortfolioDeps`, `listCrossProjectLinks`); per-project History view (AuditLog); SteerCo report `/architecture/report` (shared `getReportData` → RAG/top-risks/asks); map PNG+PDF export (`html-to-image` + client `pdf-lib`) + report PDF (server `pdf-lib`, selectable text). pdf-lib→deps, +html-to-image. 38/38 tests; report data/cross-links/PDF-bytes + SSR verified. "PDF all projects" deferred. |
| 0.4.0 | 2026-12-06 | Phase 4 Stage 6 → **Phase 4 COMPLETE**: `ProjectBudget` editable plan/actual + used% + Capacity view (>8 open = high load) on portfolio; whole-app light mode (palette→CSS vars, dark default + `[data-theme="light"]`, top-bar toggle + pre-paint script). 39/39 tests; budget/capacity/theme wiring verified. Map canvas stays dark in light mode (noted). |
| 0.4.2 | 2026-12-06 | **Auth + e2e**. (1) Credentials login replacing single-operator placeholder: `User` +`username`/`passwordHash` (migration `user_credentials`, additive); scrypt hashing (Node stdlib, no dep); HMAC signed-cookie sessions (Web Crypto, node+edge); `middleware.ts` route guard (all routes except `/login`); `/login` page + topbar user/sign-out; seeded 4 users (`taka.feb`, `rafii.pm`, `dylan.karam`, `raka.pradana`), all role `IT_BUSINESS_PARTNER`, password hashed at seed. `SESSION_SECRET` in `.env`. Verified guard redirect + authed 200. (2) Resolves tech-debt #1: e2e test (create node → link dependency → reload scope → still a dashed `dep` edge). 49 tests; typecheck/lint/build green. Per-role RBAC still not differentiated (all one role). |
| 0.4.1 | 2026-12-06 | **CR-002 EDA-Map refinement** (branch `feat/eda-map-refine`). (1) Seed backfill: 22 AIPL surrounding nodes get sample criticality/status/owner + 6 deps (`PLACEHOLDER`-labelled) — fixes KPI "0/0/0". (2) Rendering: criticality/status/edge CSS tokens (dark+light, AA); collision-free radial (leaf-angle + adaptive ring radius, unit-tested no-overlap for 22/200/500 in both modes); custom floating edges (bezier/straight hierarchy, bowed dashed dependency, dotted association, red blocked) replacing `smoothstep` elbows; pill-card nodes (badge + 2-line label + status glyph + chevron); toolbar moved out of canvas; hover focus-mode; theme-aware canvas. (3) Backend: migration `eda_edge_types_state` (node `progress`; relationship `lineStyle`/`state`/`createdByUserId`) additive+reversible; `ASSOCIATION` type; `updateRelationship` (retype/state/label, dup-guard, audit); `getProjectKpis` server-side (formula documented, = 22/4/2/9%/7). (4) Interactions: connect-mode draw links, right-click context menu, edge click → retype/state/delete, expand/collapse all, progress field. (5) Export: A3-landscape print-ready PDF (title/KPI/legend/footer "Confidential", forced-light capture) + presentation fullscreen mode. 48/48 tests (+9); typecheck/lint/build green; AIPL map page 200. |

*(Append a new row for every accepted change. Update sections 7 and 8 as implementation progresses.)*
