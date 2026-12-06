# Changelog

All notable changes to this project. Versions are tracked per `docs/CHANGE_CONTROL.md`.

## [0.4.0] — 2026-12-06 — Phase 4 Architecture Workspace — Stage 6 (budget, capacity, light mode) → Phase 4 COMPLETE

### Added
- **Budget** (`ProjectBudget`): editable planned/actual (Rp juta) per project with used-% on the portfolio index (`BudgetCapacity`, `upsertBudget`/`listBudgets`); values entered in-app, confidence placeholder.
- **Capacity** view: open items per PIC across all projects; **>8 open = High load** badge (`getCapacity`).
- **Whole-app light mode** (approved): palette tokens (`cloud-white`, `deep-navy`, `lab-black`, `muted`, `electric-blue`, `signal-mint`) now resolve to CSS variables; dark is the default identity, light applies via `:root[data-theme="light"]`. Theme toggle in the top bar (persisted in `localStorage`), pre-paint script in the layout avoids flash.

### Verified
- Typecheck 0 · lint clean · **39/39 tests** (1 new: budget used-% + capacity high-load) · build OK.
- Runtime: portfolio shows Budget (used 50% from seeded 500/1000) + Capacity (Cap PIC); theme script + toggle present; built CSS contains `[data-theme="light"]` tokens. Cleaned up; 33 AIPL intact.

### Notes / honest limits
- Light-mode visual flip is browser-only (localStorage toggle); the mechanism (CSS vars both themes, token mapping, toggle, pre-paint) is in place and the light tokens are confirmed in the build. The **React Flow map canvas stays dark-styled** in light mode (map uses its own palette); the surrounding app chrome flips.
- "PDF of all projects" remains deferred (Stage 5 note).

**Phase 4 (Architecture Workspace / EDA Map) is now complete across all 6 stages.**


## [0.4.0-phase4.5] — 2026-12-06 — Phase 4 Architecture Workspace — Stage 5 (portfolio deps, history, report, export)

### Added
- **Portfolio cross-project dependencies** (`PortfolioDeps` on `/architecture`): list existing cross-project links + add (two project-grouped node pickers, must span different projects) / remove — via governed `addRelationship`/`removeRelationship`. `listCrossProjectLinks()` service.
- **History view** (workspace tab): per-project change history from `AuditLog` (filtered by `projectCode` stored in snapshots) — when / who / action / entity / reason.
- **SteerCo report** (`/architecture/report`): RAG per project, Top 5 risks, Decisions/actions needed — one `getReportData()` feeding both the HTML page and the PDF (numbers never diverge). Linked from the portfolio index.
- **Export:** map **PNG** (`html-to-image`) + map **PDF** (client `pdf-lib`, PNG embedded on A4 landscape) from the map toolbar; **SteerCo report PDF** (`lib/server/report-pdf.ts`, `pdf-lib` **selectable-text** tables, A4 landscape, light theme) via `reportPdfAction` (base64 → browser download).
- **Dependency change (CR-001):** `pdf-lib` moved dev → **dependencies**; added `html-to-image`.

### Verified
- Typecheck 0 · lint clean · **38/38 tests** (1 new: cross-project link listed + report RAG=Red) · build OK (`/architecture/report` added).
- Runtime (seeded cross-project data): `getReportData` → 4 projects, MDM RAG **Red**, 1 top risk, 2 asks; `listCrossProjectLinks` → MDM→NDL; `buildReportPdf` → 2433 bytes, `%PDF-` magic. SSR: report page (all sections + Export PDF), portfolio (Cross-project dependencies + MDM→NDL link + SteerCo link), MDM workspace history tab. Cleaned up; 33 AIPL intact.

### Known / deferred
- "PDF of all projects" (one map per project) is **not** implemented — it needs off-screen rendering of each map; deferred. Single-map PNG/PDF + report PDF are implemented.
- Map PNG/PDF capture runs in the browser (html-to-image); not automatable here. Report PDF generation is server-side and byte-verified.


## [0.4.0-phase4.4] — 2026-12-06 — Phase 4 Architecture Workspace — Stage 4 (KPI, filters, search, views, impact)

### Added
- **`ArchitectureWorkspace`** client shell owning view/filter/search state: **KPI strip** (Total items, Critical open, At Risk, % Complete — clickable → sets filter), **filters** (criticality, status incl. "Not done"), **needs-action** alert (overdue OR Critical/High missing PIC/target), **cross-project search** (jumps to other projects' maps), and a **view switcher**.
- **Views** (`views.tsx`): **List** (sorted by criticality→status), **Matrix** (criticality × status counts; cell click → filtered list), **Roadmap** (target ◆ / baseline ◇ / today line / slip days), **RAID** (open items by node, criticality-sorted). All read from the same domain fns.
- **Impact analysis** in the detail panel: "Analyze impact" highlights downstream nodes on the map (dims the rest) via `impactDownstream` over **all** relationships (cross-project, cycle-safe); out-of-project affected items listed by name + project. Engine also dims nodes that fail the active filter.
- Service: `listGlobalNodeIndex()` (cross-project search + impact labels).

### Verified
- Typecheck 0 · lint clean · **37/37 tests** (domain rules incl. impact/RAG/overdue already covered in Stage 1) · build OK.
- Runtime (seeded 3 MDM nodes): SSR KPI = Total 3 / Critical open 1 / At Risk 1 / %Complete 33%; view switcher shows matrix/roadmap/raid; needs-action alert present; portfolio index MDM RAG = **Red** (correct). Cleaned up; 33 AIPL intact.

### Notes
- List/Matrix/Roadmap/RAID + impact highlight are interactive client views; KPI/portfolio numbers are SSR-verifiable (shown above). Drag/zoom and in-map impact dimming are browser-only; underlying logic is unit-tested.
- Portfolio cross-project dependency editing, history, SteerCo report, and PNG/PDF export are Stage 5; budget/capacity/light mode Stage 6.


## [0.4.0-phase4.3] — 2026-12-06 — Phase 4 Architecture Workspace — Stage 3 (CSV import/export)

### Added
- **`ImportDialog`** (`components/architecture/import-dialog.tsx`): download template, fill example, choose file (UTF-8 with windows-1252 fallback) or paste, merge/replace radio, debounced **preview** (new/updated/links/removed + warnings + unresolved PICs), "create missing stakeholders" checkbox, Apply. Replace and PIC-on-filled rows prompt confirmation via the shared runner. Opened from the map toolbar.
- **CSV export** (`exportCsv` service + `exportCsvAction`): per-project surrounding → formula-injection-safe CSV (`toCsv`), downloaded in-browser (BOM for Excel). Toolbar "Export CSV" button.
- Import pipeline (parse → normalize → plan → transactional apply) was built in Stage 1; this stage wires the UI + preview + export.

### Verified
- Typecheck 0 · lint clean · **tests 37/37** (2 new: CSV export header/labels/deps + formula-safe; confirmed-replace removes old + creates new transactionally) · build OK.
- Runtime round-trip e2e: import 2 nodes + 1 dependency (merge, 0 warnings) → `exportCsv` returns correct header + `Child Y,Root X,Critical,At Risk` + dependency on the influencing row → cleanup 0. Pages `/architecture` + `/architecture/MDM` 200.

### Notes / honest limits
- PNG/PDF export is **Stage 5** (not this stage). Dialog interactions (file pick, preview debounce) are browser-only; the import/apply/export logic is covered by tests + the service round-trip e2e.
- Cross-project dependency targets are omitted from a project's CSV export (label out of scope); per-project surrounding only.


## [0.4.0-phase4.2] — 2026-12-05 — Phase 4 Architecture Workspace — Stage 2 (map engine + CRUD + detail + drag)

### Added
- **`@xyflow/react@12`** (React Flow; React 18 compatible). Loaded client-only via `next/dynamic` (`ssr:false`) through `components/architecture/map-client.tsx` — React Flow touches the DOM on mount.
- **`ArchitectureMapEngine`** (`components/architecture/architecture-map-engine.tsx`): single reusable engine (scope passed as data; ready for INITIATIVE / AIPL_CONSOLIDATED later). Tree + radial layout (`layout.ts`), zoom/pan/fit/minimap/controls, collapse/expand branches, virtual project root (derived, not stored), parent edges + dashed dependency edges.
- **Custom node** (`map-node.tsx`): criticality letter (C/H/M/N) + status glyph (✓▶!○) + needs-action marker — not colour-only (a11y). Confidence shown in panel.
- **Node CRUD + detail panel** (`node-detail-panel.tsx`): name, reparent, criticality, status, PIC, target (+baseline read-only), notes, add child, delete subtree, dependencies add/remove, RAID add/toggle. Governed changes carry a **reason** field; HIGH-risk (PIC/baseline) prompt confirmation via the shared runner.
- **Drag-and-drop:** drag a node onto another = reparent (cycle-/cross-project-guarded server-side); drag to empty space = save position (`moveNode`, no audit). **Undo** last move/reparent (button + Ctrl/Cmd+Z) via server action. `Esc` clears selection.
- **Routes:** `/architecture` (portfolio RAG/complete/overdue/critical-open index, computed from domain fns; empty project = "No data"), `/architecture/[projectCode]` (map; restricted to the 4 project codes). Nav label → **"Enterprise Data Map"**.
- Responsive: detail panel is a right column on ≥md, a bottom sheet (<45% height) on small screens.

### Verified
- Typecheck 0 · lint clean · **tests 35/35** (unchanged; backend logic covered in Stage 1) · build OK (engine code-split; `[projectCode]` route 1.3 kB server + lazy RF chunk).
- Runtime: `/architecture` renders portfolio (all projects "No data" while empty); `/architecture/MDM|AIPL` 200, engine mounts client-side ("Loading map…" SSR placeholder). Data-path e2e: create 2 nodes + 1 relationship → `getProjectScope` returns them (parent correct) + portfolio items=2 → delete subtree → 0. DB clean after; 33 AIPL intact.

### Known / honest limits
- React Flow interactions (actual drag, zoom, minimap) are only exercisable in a browser; not driven by automated tests here. Logic (reparent cycle guard, governance, impact) is unit/integration-tested in Stage 1.
- `/architecture/[projectCode]` with an unknown code renders the 404 page but returns HTTP 200 — same Next `notFound()`/dynamic quirk tracked for Phase 6.
- Cross-project search, filters, KPI strip, and the list/matrix/roadmap/RAID views are Stage 4; portfolio dependency editing + report + export are Stage 5; budget/capacity/light mode Stage 6.


## [0.4.0-phase4.1] — 2026-12-05 — Phase 4 Architecture Workspace — Stage 1 (backend)

Implements CR-001 (see `docs/CHANGE_CONTROL.md`). Stage 1 = schema + migration + domain + service + Zod + actions + tests. No UI yet (Stage 2).

### Added
- **Migrations adopted** (`prisma migrate dev`): baseline `init_eda_architecture` captures full schema; dev DB recreated + reseeded (33 AIPL intact).
- **Schema:** `ArchitectureNode` (+parentId self-relation, status, criticality, ownerStakeholderId→Stakeholder, targetDate, baselineDate, isPinned; category default OTHER); `ArchitectureRelationship` unique(source,target,type); `RaidItem` (+archNodeId→ArchitectureNode, mitigation); new `ProjectBudget`.
- **`lib/domain/architecture.ts`** (pure, tested): vocabularies, `isOverdue`, `needsAction`, `percentComplete`, `projectRag` (empty→NO_DATA), `subtreeIds`, `wouldCreateCycle`, `impactDownstream` (cross-project, cycle-safe), `topRisks`, `slipDays`, `jakartaToday`.
- **`lib/domain/architecture-csv.ts`** (pure, tested): `parseCsv` (delimiter auto, quotes, BOM), `csvQuote`/`toCsv` (formula-injection safe), value mapping, `normalizeRows` (row limit 300, unknowns warn), `planImport` (merge/replace diff, cycle warn, `dependensi`=X→item).
- **`lib/services/architecture.ts`** (DTOs + governed mutations): createNode/updateNode/moveNode/reparentNode/deleteNode, add/removeRelationship, add/toggleRaid, upsertBudget, getProjectScope, portfolioSummary, historyForProject, transactional `applyImportPlan`.
- **`app/actions/architecture.ts`** (ActionResult): all mutations + `previewImportAction`/`applyImportAction`.
- **Governance:** `governance.ts` += `ReasonRequiredError`, `EditConflictError`; `action-result.ts` surfaces `needsReason`/`conflict`. Move position = no audit; change-filled-criticality/target = MEDIUM+reason; change-filled-PIC/baseline = HIGH+reason+confirm; delete node w/ children/rels/RAID = HIGH; import replace = HIGH; `updatedAt` optimistic-lock conflict.

### Verified
- Typecheck 0 · lint clean · **tests 35/35** (21 new Phase 4: rules incl empty-project RAG, reparent cycle, cross-project impact BFS, CSV parse/limit/injection/plan, governance reason/confirm/conflict, transactional import, 33-AIPL invariant) · build OK.
- DB clean after tests: 0 arch nodes/rels/budgets; 33 AIPL + 4 projects intact.

### Notes
- No UI this stage; `/architecture` still placeholder (replaced in Stage 2).
- `pdf-lib` still devDependency (moves to dependencies in Stage 5).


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
