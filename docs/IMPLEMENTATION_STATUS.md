# Implementation Status

**Project:** IT Business Partner Workspace
**Current Version:** 0.1.0
**Current Phase:** Phase 1 — Foundation (scaffold complete; data/dashboard pending Step 8)
**Date:** 2026-12-05

---

## Step 7 — Application Scaffold: DONE ✅

### Verification Results
| Check | Command | Result |
|-------|---------|--------|
| Toolchain | `node -v` / `npm -v` | Node v24.14.0, npm 11.9.0 ✅ |
| Install | `npm install` | 440 packages added ✅ |
| Security patch | `npm i next@14.2` | Next upgraded 14.2.15 → **14.2.35** (patched) ✅ |
| Prisma client | `npx prisma generate` | Generated v5.22.0 ✅ |
| DB sync | `npx prisma db push` | `prisma/dev.db` in sync ✅ |
| Tests | `npx vitest run` | 3/3 passed ✅ |
| Typecheck | `tsc --noEmit` | 0 errors ✅ |
| Build | `npm run build` | Compiled successfully; 17 routes static ✅ |
| Runtime (home) | `curl /` | HTTP 200, renders "Executive Portfolio Dashboard" ✅ |
| Runtime (module) | `curl /approvals`, `/architecture` | HTTP 200, render module placeholders ✅ |
| 404 handling | `curl /does-not-exist` | HTTP 404 ✅ |

### What Exists Now
- Next.js 14.2.35 (App Router) + React 18.3 + TypeScript (strict) app.
- Tailwind theme with the approved palette tokens.
- App shell: collapsible sidebar (nav tree + 4 projects + phase badges), top bar (search, approvals badge, notifications, user).
- Dashboard scaffold (structure + states; no fabricated metrics).
- 14 top-level routes — Phase-1 ones real, later ones honest placeholders (no broken routes, no faked functionality).
- Error boundary, loading skeleton, 404 page.
- Prisma + SQLite configured; `AppMeta` connectivity model migrated.
- Structured logger; Zod available; Vitest with passing smoke tests.

### Known Issues / Limitations
- `npm audit` reports vulnerabilities in the transitive dev dependency tree (mostly build-time tooling). Next.js itself patched to 14.2.35. Full remediation scheduled in Phase 6 (hardening).
- Running on a Windows filesystem via WSL2; `npm install` is slow (~3 min) but functional.
- Only `AppMeta` exists in the DB — the 4 projects and 33 AIPL initiatives are seeded in Phase 1 implementation (Step 8), not yet present.
- No auth, governance services, pipelines, maps, reporting, or integrations yet (by design; see roadmap).

---

---

## Step 8 — Phase 1 Implementation: DONE ✅

### Verification Results
| Check | Result |
|-------|--------|
| Full domain schema pushed | `prisma db push` in sync ✅ |
| Seed (idempotent) | 4 projects + 33 AIPL initiatives ✅ |
| DB integrity | projects [AIPL,MDM,MM,NDL]; totalInitiatives=33; aiplInitiatives=33; uniqueCodes=true; all linked+formatted AIPL-001..033; nonAipl=0 ✅ |
| Typecheck | 0 errors ✅ |
| Tests | 3/3 passed ✅ |
| Build | compiled; 4 project pages prerendered ✅ |
| Dashboard | HTTP 200, KPIs from DB (Total Projects, Total Initiatives w/ AIPL:33, progress, risks/issues, approvals, upcoming milestones, recent updates) ✅ |
| Portfolio / Projects | HTTP 200, list 4 projects from DB ✅ |
| Project Overview `/projects/AIPL` | HTTP 200, renders 33 initiatives (AIPL-001..033) ✅ |
| `/projects/MDM` | HTTP 200 ✅ |
| Invalid `/projects/NOPE` | renders 404 page (graceful) — status 200 (Next quirk, see Known Issues) ⚠ |
| Server errors | none ✅ |

### What Exists Now (functional)
- Live Executive Portfolio Dashboard computing KPIs from persisted data (no fabricated values).
- 4 persisted projects; exactly 33 persisted AIPL initiatives (placeholder names, "Awaiting data").
- Project Portfolio list, Projects grid, Project Overview with AIPL initiative grid.
- Full domain schema in place (23 logical entities) ready for Phase 2+ services.

### Known Issues
- Invalid project URL returns the 404 page but HTTP **200** (Next `notFound()`/dynamic quirk) — Phase 6 hardening.
- `/projects/[code]` prerendered at build; mutation-driven revalidation added in Phase 2.
- Only projects/initiatives seeded; other tables empty by design.

---

---

## Step 9 — Phase 2 Implementation: DONE ✅

### Verification Results
| Check | Result |
|-------|--------|
| Schema (task dependency) pushed | in sync ✅ |
| Typecheck | 0 errors ✅ |
| Build | 25 pages; 4 workspace pages prerendered ✅ |
| Tests | 8/8 (3 smoke + 5 Phase 2 integration) ✅ |
| CREATE/UPDATE audited | verified ✅ |
| Referenced-task delete needs confirm | verified (HIGH) ✅ |
| Approved-baseline milestone update needs confirm | verified ✅ |
| Change primary PIC needs confirm | verified (HIGH) ✅ |
| Workspace `/projects/[code]/workspace` | 200, renders 6 tabs ✅ |
| Global `/tasks /milestones /raid /decisions` | 200 (reuse panels) ✅ |
| Audit Trail `/audit` | 200, shows real entries ✅ |
| Test data cleanup | 0 leftover tasks/milestones ✅ |

### What Exists Now (functional)
- Project Detail Workspace with tabs: Overview (health/progress editor + counts), Tasks, Milestones, RAID, Decisions, Stakeholders.
- Full CRUD for tasks, milestones, RAID, decisions, stakeholders + assignments, task dependencies, project health.
- Governance enforced: HIGH-risk deletes/baseline edits/PIC changes require explicit confirmation; every applied change audited (actor/action/before/after/source).
- Audit Trail read view; global module pages reuse the same panels.

### Known Issues
- Approval *queue* (intercepting PDF/WhatsApp proposals) is Phase 3; Phase 2 operator edits apply directly + audited, HIGH-risk needs confirm.
- Single operator actor until auth (Phase 6); RBAC matrix not yet enforced.
- Invalid `/projects/[code]` → 404 page but HTTP 200 (Next quirk) — Phase 6.

---

---

## Step 10 — Phase 3 Implementation: DONE ✅

### Verification Results
| Check | Result |
|-------|--------|
| PDF text extraction (pdfjs-dist) | real PDF upload→extract, page refs ✅ |
| Extraction = no invention | only source text surfaced ✅ |
| WhatsApp parse + missing-PIC flag | verified ✅ |
| Proposal NOT applied until approved | verified (no record pre-approval) ✅ |
| Approve → creates record + audit w/ source | verified ✅ |
| Milestone needs date to apply | verified (edit-before-approve) ✅ |
| Reject creates nothing + audits | verified ✅ |
| Typecheck / Build / Tests | 0 errors / 25 routes / 14/14 ✅ |
| Runtime /documents /inbox /approvals | 200; pending proposal shows in queue w/ source ref ✅ |

### What Exists Now (functional)
- PDF upload → per-page extraction → review → propose; WhatsApp paste → parse → propose.
- Approval Queue: approve (applies + audits with source) / reject / edit-before-approve; HIGH-risk needs confirm.
- Proposed-change pipeline guarantees nothing hits domain records without human approval.
- Audit Trail read view; live approvals badge.

### Known Issues
- Extraction is a deterministic keyword heuristic (no LLM) — limited recall by design; everything is human-reviewed.
- No OCR for scanned PDFs; single operator until auth (Phase 6); invalid `/projects/[code]` → HTTP 200 (Phase 6).
- `dev.db` holds append-only audit entries from verification (genuine). Pristine reset: `npm run prisma:push -- --force-reset && npm run db:seed`.

---

---

## Phase 4 — Architecture Workspace (EDA Map) — Stage 1 (backend): DONE ✅

CR-001 approved. Integrating the "Peta Enterprise Data Analytics" prototype as a native feature over 6 stages. Stage 1 = data layer + domain + services + actions + tests (no UI yet).

| Check | Result |
|-------|--------|
| Migration adopted (`prisma migrate dev`) | baseline `init_eda_architecture`; dev DB reseeded ✅ |
| Schema additions | ArchitectureNode/Relationship/RaidItem + ProjectBudget ✅ |
| Pure domain + CSV domain | implemented + unit-tested ✅ |
| Service (DTOs + governed mutations + transactional import) | ✅ |
| Server actions | ✅ |
| Typecheck / lint / build | 0 errors / clean / OK ✅ |
| Tests | **35/35** (21 new Phase 4) ✅ |
| Invariant: 33 AIPL initiatives | intact ✅ |
| DB clean after tests | 0 arch nodes/rels/budgets ✅ |

**Decisions in effect (CR-001):** Branch Performance = MM; change filled PIC/target/criticality = confirm + mandatory reason (no Approval Queue); UI English; budget in-app; light mode whole-app (Stage 6); PDF = pdf-lib text tables + map PNG.

**Stage plan:** 1 data/domain/service ✅ · 2 map engine + CRUD + detail panel + drag ✅ · 3 CSV import/export ✅ · 4 KPI/filter/search/list/matrix/roadmap/RAID/impact ✅ · 5 portfolio/history/report/export ✅ · 6 budget/capacity/light mode ✅ — **Phase 4 COMPLETE**.

### Stage 6 (budget/capacity/light mode) — DONE ✅
- `ProjectBudget` editable plan/actual (Rp juta) + used% on portfolio; Capacity view (open per PIC, >8 = high load); whole-app light mode (CSS-var palette, dark default, `[data-theme="light"]`, top-bar toggle + pre-paint script).
- Typecheck 0, lint clean, 39/39 tests, build OK; budget used-%/capacity/theme wiring verified; cleaned up; 33 AIPL intact.
- Map canvas stays dark in light mode (noted); "PDF all projects" still deferred.

### Stage 5 (portfolio/history/report/export) — DONE ✅
- Portfolio cross-project dependency add/remove (`/architecture`); per-project History view (from AuditLog); SteerCo report page (`/architecture/report`: RAG + top-5 risks + decisions needed, shared `getReportData`).
- Export: map PNG (`html-to-image`) + map PDF (client `pdf-lib`); SteerCo report PDF (server `pdf-lib`, selectable text, A4 landscape). `pdf-lib` → dependencies; `html-to-image` added.
- Typecheck 0, lint clean, 38/38 tests, build OK; report data/cross-links/PDF-bytes + SSR verified; cleaned up; 33 AIPL intact.
- Deferred: "PDF of all projects" (off-screen multi-map render).

### Stage 4 (KPI/filters/search/views/impact) — DONE ✅
- `ArchitectureWorkspace`: KPI strip (clickable), criticality/status filters, needs-action alert, cross-project search, view switcher.
- Views: List, Matrix (clickable cells → filtered list), Roadmap (target/baseline/today/slip), RAID.
- Impact analysis (detail panel → map highlight, cross-project cycle-safe; out-of-scope items listed). Filter dims non-matching nodes.
- Typecheck 0, lint clean, 37/37 tests, build OK; SSR KPI + portfolio RAG verified with seeded data; cleaned up; 33 AIPL intact.

### Stage 3 (CSV import/export) — DONE ✅
- `ImportDialog`: template/fill/file(UTF-8+win-1252)/paste, merge-replace, debounced preview (new/updated/links/removed + warnings + unresolved PICs + create-missing checkbox), Apply with HIGH-confirm (replace / PIC-on-filled). CSV export (formula-safe) via toolbar.
- Typecheck 0, lint clean, 37/37 tests (2 new), build OK; import→export round-trip e2e verified; pages 200.
- PNG/PDF export deferred to Stage 5.

### Stage 2 (map engine) — DONE ✅
- `@xyflow/react@12` (client-only via `next/dynamic ssr:false`). Single `ArchitectureMapEngine` (tree+radial layout, zoom/pan/fit/minimap, collapse/expand, virtual root, parent + dashed dependency edges, a11y node = letter+glyph not colour-only).
- Node CRUD + detail panel (reparent, criticality, status, PIC, target/baseline, notes, child, delete subtree, dependencies, RAID) with reason field + HIGH-risk confirm.
- Drag = reparent (guarded) or move (no audit); Undo last op; Esc clears.
- Routes `/architecture` (portfolio index) + `/architecture/[projectCode]` (map); nav "Enterprise Data Map".
- Typecheck 0, lint clean, 35/35 tests, build OK; pages 200; data-path e2e verified; DB clean; 33 AIPL intact.
- Browser-only interactions (drag/zoom) not automatable here — logic covered by Stage 1 tests.

---

## Phase Progress
| Phase | Status |
|-------|--------|
| 1 — Foundation | DONE ✅ |
| 2 — Project Management | DONE ✅ |
| 3 — Document & Progress Intelligence | DONE ✅ |
| 4 — Architecture Intelligence | DONE ✅ (EDA Map, all 6 stages) |
| 5 — Management Reporting | NOT_STARTED |
| 6 — Integration & Hardening | NOT_STARTED |

## Next Step
Phase 4 complete. Next: the original roadmap's **Step 12 / Phase 5 — Management Reporting** (editable PowerPoint generation + PDF) OR Phase 6 integration/hardening — per the IT BP Workspace roadmap. Awaiting user direction. (The EDA-Map integration prompt is fully delivered.)
