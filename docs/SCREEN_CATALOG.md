# Screen Catalog

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

Index of all screens. Full specs in `UI_UX_SPECIFICATION.md`. Routes are proposed (Next.js App Router).

| # | Screen | Route (proposed) | Module | Primary Entities | Key Actions | Highest Risk Action |
|---|--------|------------------|--------|------------------|-------------|---------------------|
| 1 | Executive Portfolio Dashboard | `/` | Overview | Project, Initiative, Milestone, RaidItem, ApprovalRequest | Drill-in, view | — (read) |
| 2 | Project Portfolio List | `/portfolio` | Portfolio | Project | Open, export Excel | LOW (export) |
| 3 | Project Overview | `/projects/[code]` | Projects | Project, Milestone, RaidItem, Decision | Edit health/progress, report | MEDIUM |
| 4 | Project Detail Workspace | `/projects/[code]/workspace` | Projects | All project entities | Tabbed CRUD | HIGH (baseline/PIC) |
| 5 | Task Tracker | `/tasks` | Tasks | Task | Create/edit/status/delete | HIGH (delete referenced) |
| 6 | Milestone Timeline | `/milestones` | Milestones | Milestone | Create/edit date/status | HIGH (baseline) |
| 7 | RAID Register | `/raid` | RAID | RaidItem | Create/edit/close/delete | HIGH (delete approved) |
| 8 | Decision Log | `/decisions` | Decision Log | Decision, ActionItem | Create/edit/link/status | HIGH (approved) |
| 9 | Document Repository | `/documents` | Documents | Document | Upload, open, delete | HIGH (delete) |
| 10 | PDF Upload & Extraction Review | `/documents/[id]/review` | Documents | Document, ExtractedInformation | Extract, approve/reject/edit | MEDIUM/HIGH |
| 11 | WhatsApp Progress Inbox | `/inbox` | Progress Inbox | ProgressUpdate | Paste, parse, propose | MEDIUM |
| 12 | Approval Queue | `/approvals` | Approvals | ApprovalRequest | Approve/reject/request/edit | HIGH (explicit confirm) |
| 13 | AIPL Consolidated Landscape | `/projects/AIPL/landscape` | Architecture | ArchitectureNode/Relationship | Explore, edit, export | MEDIUM |
| 14 | AIPL Initiative Detail | `/projects/AIPL/initiatives/[code]` | Projects/AIPL | Initiative + linked | Edit, open map, report | MEDIUM |
| 15 | Individual Initiative Architecture Map | `/projects/AIPL/initiatives/[code]/map` | Architecture | ArchitectureNode/Relationship | Node/rel CRUD, export | MEDIUM |
| 16 | Project Architecture Map | `/projects/[code]/map` | Architecture | ArchitectureNode/Relationship | Node/rel CRUD, export | MEDIUM |
| 17 | PowerPoint Report Builder | `/reports` | Reporting | Report (+ approved data) | Generate/preview/export/publish | HIGH (publish) |
| 18 | Audit Trail | `/audit` | Audit | AuditLog | View, export | — (append-only) |
| 19 | Settings & Integrations | `/settings` | Settings | IntegrationConfiguration, User, policy | Policy, Excel, creds, roles | HIGH (policy/creds) |

---

## Route Notes
- AIPL initiative routes use the initiative `code` (AIPL-001..AIPL-033).
- Project routes use `code` (MDM, NDL, AIPL, MM).
- `/approvals` shows a live pending-count badge in sidebar + top bar.
- Architecture maps exist at 3 scopes: 4 project maps (#16), 33 initiative maps (#15), 1 consolidated (#13) = 38 map views total.

## Shared Components (reuse, not duplication)
Per `UI_UX_SPECIFICATION.md` §A.8, these screens are compositions of single shared components scoped by prop — no function is implemented twice:
- `TaskTable` → #5 (global) reused in #4 Tasks tab, #14 Tasks.
- `MilestoneTimeline` → #6 reused in #4 Milestones tab.
- `RaidTable` → #7 reused in #4 RAID tab, #14 RAID.
- `DecisionTable` → #8 reused in #4 Decisions tab, #14 Decisions.
- `DiffView` → #10, #11, #12, #18.
- **`ArchitectureMapEngine(scopeType, scopeId)`** → the SINGLE engine behind all 38 map views (#13 `AIPL_CONSOLIDATED`, #15 `INITIATIVE`, #16 `PROJECT`). Each scope loads its own distinct nodes/relationships/layout. **Not 38 components.**

## State Coverage Matrix
Every screen defines Empty / Loading / Error + Responsive per `UI_UX_SPECIFICATION.md` §A.6 (universal states) and its own spec. "Standard" in a spec = inherits A.6 universal states.

| # | Screen | Empty | Loading | Error | Responsive |
|---|--------|:-----:|:-------:|:-----:|:----------:|
| 1 | Executive Portfolio Dashboard | ✔ | ✔ | ✔ | ✔ |
| 2 | Project Portfolio List | ✔ | ✔ | ✔ | ✔ |
| 3 | Project Overview | ✔ | ✔ | ✔ | ✔ |
| 4 | Project Detail Workspace | ✔ (per tab) | ✔ | ✔ | ✔ |
| 5 | Task Tracker | ✔ | ✔ | ✔ | ✔ |
| 6 | Milestone Timeline | ✔ | ✔ | ✔ | ✔ |
| 7 | RAID Register | ✔ | ✔ | ✔ | ✔ |
| 8 | Decision Log | ✔ | ✔ | ✔ | ✔ |
| 9 | Document Repository | ✔ | ✔ | ✔ | ✔ |
| 10 | PDF Upload & Extraction Review | ✔ | ✔ | ✔ | ✔ |
| 11 | WhatsApp Progress Inbox | ✔ | ✔ | ✔ | ✔ |
| 12 | Approval Queue | ✔ | ✔ | ✔ | ✔ |
| 13 | AIPL Consolidated Landscape | ✔ | ✔ | ✔ | ✔ |
| 14 | AIPL Initiative Detail | ✔ | ✔ | ✔ | ✔ |
| 15 | Individual Initiative Architecture Map | ✔ | ✔ | ✔ | ✔ |
| 16 | Project Architecture Map | ✔ | ✔ | ✔ | ✔ |
| 17 | PowerPoint Report Builder | ✔ | ✔ | ✔ | ✔ |
| 18 | Audit Trail | ✔ | ✔ | ✔ | ✔ |
| 19 | Settings & Integrations | ✔ | ✔ | ✔ | ✔ |

Governance cues present on all applicable screens: "Proposed" badge (pending), baseline lock icon, "Not connected" for integrations, placeholder/demo labeling (DR-005).

## Approval & Audit Guarantees (cross-reference)
- HIGH-risk actions (delete approved, overwrite baseline, change PIC/ownership, publish report, change credentials/policy) require an **explicit-confirm Dialog** (#12 + originating screen) — see `APPROVAL_POLICY.md` §2–3.
- Approved baselines (`isApprovedBaseline=true`) cannot change without an ApprovalRequest — see `SECURITY_AND_ACCESS_CONTROL.md` §4.
- Audit Trail (#18) stores previous value, new value, actor, timestamp, and source (when available) — see `DATA_MODEL.md` AuditLog.

## Responsive Summary
Desktop-first (≥1280px). ≤1024px: split/3-pane views stack, sidebar → icons. ≤768px: single column, tabs → dropdowns, drawers full-screen, tables/maps scroll in their own container (page never scrolls horizontally).
