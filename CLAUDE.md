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
- **PDF:** pdfjs/pdf-parse text + table heuristics (page refs). **PPTX:** PptxGenJS (native editable objects, never images). **PDF export:** headless render / pdf-lib. **Excel:** SheetJS/exceljs.
- **Auth:** Auth.js (credentials now, SSO/Entra later). **File storage:** local `uploads/` behind a storage abstraction.
- Any technology change requires a Change Control entry (reason + impact) — see `docs/CHANGE_CONTROL.md`.

---

## 3. Folder Structure (planned — created from Phase 1/Step 7)
```
/app                 Next.js routes (App Router)
/components          shared UI (TaskTable, DiffView, ArchitectureMapEngine, ...)
/components/ui       shadcn primitives
/lib/services        domain services (project, task, approval, audit, document, ...)
/lib/validation      Zod schemas
/lib/db              Prisma client
/prisma              schema.prisma + migrations + seed
/uploads             local file storage (git-ignored)
/docs                all project documentation
/tests               unit / integration / e2e
```
*(Scaffold not yet created — this is the target layout.)*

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
- **Current phase:** Phase 3 — Document & Progress Intelligence COMPLETE and verified (build + 14/14 tests + runtime green). PDF upload+extraction (pdfjs-dist, page refs), WhatsApp paste parsing, proposed-change pipeline, Approval Queue (apply/reject/edit with audit+source), Audit Trail.
- **Next step:** Step 11 — Phase 4 (architecture workspace: single map engine, 4 project maps, 33 initiative maps, 1 consolidated AIPL landscape). Awaiting user approval.
- **Current version:** `0.3.0`.
- **Toolchain:** Node v24.14.0, npm 11.9.0. Next.js 14.2.35 (patched), React 18.3, Prisma 5.22 + SQLite, pdfjs-dist 4.
- **Run:** `npm install` → `npm run prisma:generate && npm run prisma:push && npm run db:seed` → `npm run dev`.

---

## 8. Known Limitations (current)
- Real initiative names/descriptions, stakeholders, and architecture details not yet provided — placeholders in use ("Awaiting data").
- Extraction is a deterministic keyword heuristic (no LLM, no invention) — limited recall by design; all candidates are human-reviewed. Smarter extractor is a future enhancement.
- No OCR for scanned/image-only PDFs (no text yielded; status surfaces this).
- Single operator actor until authentication (Phase 6); RBAC matrix defined but not enforced yet.
- No architecture maps, reporting, or integrations implemented yet (Phases 4–6).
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

*(Append a new row for every accepted change. Update sections 7 and 8 as implementation progresses.)*
