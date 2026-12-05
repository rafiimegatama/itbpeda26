# Changelog

All notable changes to this project. Versions are tracked per `docs/CHANGE_CONTROL.md`.

## [0.3.0] — 2026-12-05 — Phase 3 Document & Progress Intelligence

### Step 10 — Phase 3 Implementation
- **PDF ingestion:** upload + `%PDF` validation + size limit; per-page text extraction via **pdfjs-dist** (replaced pdf-parse, whose bundled pdfjs was too old to parse modern PDFs); stores `Document` + `ExtractedInformation` with **page references** (null when a page can't be resolved — never fabricated); reporting-period detection; duplicate-title flagging vs existing records.
- **Deterministic extraction** (`extraction.ts`): keyword/line classifier → task/milestone/risk/issue/decision/action/status candidates with confidence; only surfaces text present in the source (no invention); low-confidence flagged `needsReview`.
- **WhatsApp parsing** (`whatsapp.ts`): splits pasted conversation into messages, classifies each into structured candidates (PIC/date/status/blockers), confidence + missing-field flags; persists `ProgressUpdate` with `rawText` retained.
- **Proposed-change pipeline + Approval Queue** (`approval.ts`): ingestion creates PENDING `ApprovalRequest`s — nothing touches domain records until a human approves. Approve applies (creates Task/Milestone/RaidItem/Decision/ActionItem/ProjectStatus) + writes an audit entry linked to the approval and source; reject discards + audits. HIGH-risk approvals require confirmation. Edit-before-approve supported (e.g. set a missing milestone date).
- **UI:** Document Repository + upload, PDF Extraction Review (per-item confidence/page/propose), WhatsApp Inbox (paste→parse→propose), Approval Queue (approve/reject/edit), basic Audit Trail. Top-bar approvals badge now live + links to the queue. Root layout made dynamic so counts stay fresh.
- Added dev dependency `pdf-lib` (test fixture generation).

### Governance enforced
- No domain record is created/updated from ingestion without an explicit human approval (proposals are PENDING until approved).
- Approved application writes an immutable audit entry with `sourceType` + `sourceRef` (document+page / WhatsApp update id).
- Nothing reported as done while pending; no approved baseline auto-updated.

### Verified
- Typecheck 0 errors; build OK (25 routes).
- Tests **14/14** (3 smoke + 5 Phase 2 + 6 Phase 3): extraction (no invention), WhatsApp parse + missing-PIC flag, proposal-not-applied-until-approved + audit+source, milestone-needs-date-to-apply, reject-creates-nothing, **real PDF upload→extract with page refs**.
- Runtime: /documents, /inbox, /approvals render; a seeded pending proposal rendered in the queue with its source ref; cleaned up.
- DB after verification: 0 tasks/milestones/documents/proposals; 33 initiatives intact; audit logs retained (append-only).

### Notes / Known Issues
- `dev.db` contains audit entries generated during automated verification (genuine, append-only). To start from a pristine seed: `npm run prisma:push -- --force-reset && npm run db:seed`.
- Extraction is a deterministic keyword heuristic (honest, no LLM/invention); recall on free-form reports is limited by design — items are human-reviewed. A smarter extractor is a future enhancement.
- Scanned/image-only PDFs yield no text (no OCR yet) — status surfaces this.
- Single operator actor until auth (Phase 6); invalid `/projects/[code]` → 404 page but HTTP 200 (Phase 6).

## [0.2.0] — 2026-12-05 — Phase 2 Project Management

### Step 9 — Phase 2 Implementation
- **Schema:** added Task self-dependency (`dependsOnTaskId`) for task dependencies.
- **Governance services:** `audit.recordAudit` (append-only AuditLog) + `audit.listAuditLogs`; `governance` risk guards (`guardDelete`, `guardBaselineUpdate`, `ConfirmationRequiredError`). Seeded an operator `User` as the audit actor (placeholder until auth in Phase 6).
- **CRUD services (Zod-validated, DTO-returning, audited):** task, milestone, raid, decision, stakeholder/assignment, project health/progress.
- **Server actions** (`app/actions/workspace.ts`): create/update/delete for each entity; HIGH-risk actions return `needsConfirm` and are retried only on explicit confirmation; `revalidatePath` after every mutation.
- **UI:** Project Detail Workspace (`/projects/[code]/workspace`) with tabs Overview · Tasks · Milestones · RAID · Decisions · Stakeholders. Reusable panels (`TaskPanel`, `MilestonePanel`, `RaidPanel`, `DecisionPanel`, `StakeholderPanel`, `HealthControl`) — the global `/tasks`, `/milestones`, `/raid`, `/decisions` pages reuse the same panels in scoped (global, read+edit) mode. Health/progress indicator editable. Basic Audit Trail read view.

### Governance enforced
- Deleting a referenced/approved record requires explicit confirmation (HIGH).
- Editing an approved-baseline (milestone date, approved decision, baseline project) requires confirmation.
- Changing primary PIC/ownership requires confirmation (HIGH).
- Every applied create/update/delete writes an immutable audit entry (actor, action, before/after, source).

### Verified
- Typecheck 0 errors; build OK (25 pages; 4 workspace pages prerendered).
- Tests **8/8** (3 smoke + 5 Phase 2 integration): CREATE/UPDATE audited; referenced-task delete, baseline-milestone update, and PIC change all correctly require confirmation.
- Runtime: workspace + all global module pages + audit = HTTP 200; workspace renders all 6 tabs; audit shows real entries.
- Test data cleaned up (0 leftover tasks/milestones); audit logs retained (append-only).

### Known Issues (carried)
- No approval *queue* yet (Phase 3) — Phase 2 edits by the operator apply directly and are audited; HIGH-risk destructive edits require explicit confirmation. The queue that intercepts PDF/WhatsApp *proposals* comes in Phase 3.
- Single operator actor until authentication (Phase 6); RBAC matrix not yet enforced.
- Invalid `/projects/[code]` returns 404 page but HTTP 200 (Next quirk) — Phase 6.

## [0.1.0] — 2026-12-05 — Phase 1 Foundation

### Step 7 — Application Scaffold
- Initialized Next.js 14.2 (App Router) + React 18 + TypeScript (strict).
- Tailwind CSS with approved palette tokens; app shell (sidebar + top bar), theme, error/loading/404.
- Prisma + SQLite configured; Vitest smoke tests; structured logger.
- 14 top-level routes (Phase-1 real, later ones honest placeholders).
- Security: upgraded Next 14.2.15 → 14.2.35 (patched).

### Step 8 — Phase 1 Implementation
- **Data model:** expanded Prisma schema to the full domain (see `docs/DATA_MODEL.md`) with string-enum fields (SQLite-portable), indexes, and relations for Project, Initiative, Task, Milestone, ProjectStatus, ProgressUpdate, Document, ExtractedInformation, Stakeholder, ProjectAssignment, RaidItem, Decision, ActionItem, ArchitectureNode, ArchitectureRelationship, ApprovalRequest, AuditLog, Report, IntegrationConfiguration, User.
- **Seed (idempotent):** 4 projects (MDM, NDL, AIPL, MM) + exactly 33 AI Product Line initiatives `AIPL-001..AIPL-033` as placeholders (names null — not invented, DR-001); integration rows seeded `NOT_CONNECTED`.
- **Services (DTO-returning):** `portfolio.getPortfolioSummary` (dashboard KPIs), `project.listProjects` / `getProjectByCode`.
- **Live screens:** Executive Portfolio Dashboard (KPIs from DB), Project Portfolio list, Projects grid, Project Overview (`/projects/[code]`) incl. AIPL 33-initiative grid.
- **Routing:** `/projects/[code]` restricted to the 4 known codes via `generateStaticParams` + `dynamicParams=false`.

### Verified
- Build ✅ · typecheck ✅ (0 errors) · tests 3/3 ✅.
- DB: 4 projects; 33 AIPL initiatives; 33 unique codes; all linked to AIPL and formatted `AIPL-001..033`; 0 non-AIPL initiatives.
- Runtime: dashboard, portfolio, projects, project overview render live data; all nav routes resolve.

### Known Issues
- Invalid project URLs (e.g. `/projects/NOPE`) render the "Page not found" page correctly (not a broken route) but Next returns HTTP **200** instead of 404 — a known Next App Router `notFound()`/dynamic quirk. Tracked for Phase 6 hardening.
- `/projects/[code]` pages prerender at build; live-edit revalidation (e.g. `revalidatePath` on mutations) is wired in Phase 2.
- `npm audit` flags transitive (mostly dev/build) vulnerabilities; full remediation in Phase 6.
- Domain tables beyond projects/initiatives are empty until later phases populate them.
