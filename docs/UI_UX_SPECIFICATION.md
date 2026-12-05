# UI/UX Specification

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

---

## Part A — Design System

### A.1 Visual Direction
Modern enterprise command center. Dark navy/black foundation, electric-blue accent, mint for positive status. High information density without clutter. Desktop-first, responsive. Professional management-reporting aesthetic — not a generic task manager.

### A.2 Color Tokens
| Token | Hex | Use |
|-------|-----|-----|
| `--lab-black` | `#0B0F17` | App background base |
| `--deep-navy` | `#131B2A` | Panels, cards, sidebar |
| `--electric-blue` | `#5685FF` | Primary accent, active nav, links, primary buttons |
| `--signal-mint` | `#37D6B0` | Positive status (On Track, Done, Confirmed) |
| `--cloud-white` | `#F1F5FC` | Primary text on dark |
| `--muted` | `#8A97AD` | Secondary text, labels |
| `--amber` | `#F5B544` | At Risk / warning (derived) |
| `--red` | `#F2566B` | Off Track / error / critical (derived) |
| `--border` | `rgba(241,245,252,0.08)` | Dividers, card borders |

Status color mapping:
- Health: ON_TRACK=mint · AT_RISK=amber · OFF_TRACK/ error=red · ON_HOLD=muted · NOT_STARTED=muted.
- DataConfidence: CONFIRMED=mint · ASSUMPTION=amber · PLACEHOLDER=muted (dashed).

### A.3 Typography
- UI font: Inter / system sans. Monospace (JetBrains Mono / ui-monospace) for IDs, codes (AIPL-001), timestamps.
- Scale: Display 28/36 · H1 22/30 · H2 18/26 · Body 14/20 · Small 12/16 · Caption 11/14. Weight 400/500/600.

### A.4 Layout Shell
- Left **sidebar** (collapsible, ~260px): logo, nav tree (Information Architecture), approvals badge.
- **Top bar** (~56px): global search, active-project context, notifications, pending-approvals badge, user/role menu.
- **Content** area: max-width fluid, 24px gutters, 12-col grid.
- Density: compact rows (40px), 8px spacing unit.

### A.5 Core Components (shadcn/ui based)
Card/Panel, DataTable (sortable/filterable/paginated), StatTile (KPI), Badge (status/confidence/risk), Tabs, Drawer/DetailPanel, Dialog (confirm — used for HIGH-risk explicit confirm), Toast, Select/Combobox, DateRange filter, Timeline/Gantt, ReactFlow canvas + node/edge detail panel, DiffView (before/after), FileDropzone, Stepper (wizards), EmptyState, Skeleton loaders, ErrorState.

### A.6 Universal States (apply to every screen)
- **Empty:** icon + short message + primary action (e.g. "No tasks yet — Add task"). Placeholder/demo data is clearly labeled as such (DR-005).
- **Loading:** skeletons matching final layout; never layout-shift.
- **Error:** inline error panel with retry + message; destructive ops never partially apply.
- **Governance cues:** proposed/pending items wear a distinct "Proposed" badge; approved baselines show a lock icon; nothing pending is shown as "done".

### A.7 Responsive Behavior (global)
- Desktop-first (≥1280px): full sidebar + multi-column.
- ≤1024px: sidebar collapses to icons; tables scroll horizontally in their own container.
- ≤768px: single column stacked; drawers full-screen; maps switch to fit-view with controls overlay.
- Page body never scrolls horizontally; wide tables/maps scroll within their own container.

### A.8 Component Reuse & No-Duplication Policy
Screens are compositions of a small set of shared, scoped components — never re-implementations. A screen's "scope" (global / project / initiative) is a prop, not a separate codebase.

**Register components (single implementation each, scoped by prop):**
| Component | Used by (global) | Reused in (scoped) |
|-----------|------------------|--------------------|
| `TaskTable` | Task Tracker (#5, no scope) | Project Workspace → Tasks tab (#4), Initiative Detail → Tasks (#14) with `scope={projectId\|initiativeId}` |
| `MilestoneTimeline` | Milestone Timeline (#6) | Project Workspace → Milestones (#4) |
| `RaidTable` | RAID Register (#7) | Project Workspace → RAID (#4), Initiative Detail → RAID (#14) |
| `DecisionTable` | Decision Log (#8) | Project Workspace → Decisions (#4), Initiative Detail → Decisions (#14) |
| `DiffView` | — | PDF Review (#10), WhatsApp Inbox (#11), Approval Queue (#12), Audit Trail (#18) |

The global screens (#5–8) render the component with **no scope filter** (all projects); the Project Workspace tabs (#4) and Initiative Detail tabs (#14) render the **same component** pre-filtered to one project/initiative. This is composition, not duplication — a change to `TaskTable` propagates everywhere.

**Single Architecture Map Engine (mandatory):**
All **38 map views** (4 project + 33 initiative + 1 consolidated) are rendered by ONE reusable engine:

```
<ArchitectureMapEngine
    scopeType = "PROJECT" | "INITIATIVE" | "AIPL_CONSOLIDATED"
    scopeId   = projectId | initiativeId | null
/>
```

- The engine owns the React Flow canvas, node/edge CRUD, confidence tags, zoom/pan/fit/minimap, grouping, search, detail panel, and export.
- Data is loaded by `(scopeType, scopeId)` from `ArchitectureNode` / `ArchitectureRelationship`; each scope therefore has its **own distinct nodes, relationships, and layout** persisted independently.
- The consolidated AIPL view (`AIPL_CONSOLIDATED`) additionally aggregates/overlays initiative-scope summary nodes (read-through), but is still the same engine with a different data provider.
- **Do NOT build 38 separate map components.** Screens 13/15/16 are thin wrappers that pass different props to this one engine.

### A.9 Provenance & Confidence Vocabulary (consistent across all UI)
Two orthogonal dimensions. Every record carries both where relevant; badges are consistent on every screen.

**Workflow state** (lifecycle of a change — from `ApprovalStatus`):
| State | Meaning | UI cue |
|-------|---------|--------|
| `Proposed` | A change awaiting review/approval; not yet applied to records. | Blue dashed "Proposed" badge; never shown as "done". |
| `Approved / Applied` | Change committed to the record. | Solid badge; lock icon if `isApprovedBaseline`. |
| `Rejected` | Declined; no data change. | Muted badge in history only. |

**Data confidence** (quality of the value itself — from `DataConfidence`):
| Confidence | Meaning | UI cue |
|------------|---------|--------|
| `Confirmed` | Verified / sourced accurate information. | Mint badge/border. |
| `Assumption` | Working assumption, not verified. | Amber badge/border. |
| `Placeholder` | Reserved slot awaiting real data (e.g. AIPL initiative names). | Muted dashed badge; "Awaiting data". |

Rule: "Proposed" (workflow) is **not** a confidence level. A value can be `Confirmed` yet still `Proposed` (awaiting approval), or `Placeholder` and already `Applied`. Both badges may appear together. No screen invents a fourth confidence term.

---

## Part B — Screen Specifications (19)

Each screen: Purpose · Layout · Components · Filters · Search · Data fields · Actions · Empty/Loading/Error · Responsive.

---

### 1. Executive Portfolio Dashboard
- **Purpose:** Single executive view of portfolio health.
- **Layout:** KPI row (top) → charts row → upcoming/attention row.
- **Components:** StatTiles (Total Projects, Total Initiatives=33 for AIPL, Pending Approvals, Open Risks/Issues), progress bar chart per project (Recharts), health donut, upcoming milestones list, recent updates feed.
- **Filters:** project, health, time window.
- **Search:** global (top bar).
- **Data fields:** project counts, initiative count, overall health, progress %, upcoming milestones, open risks/issues, pending approvals, recent updates.
- **Actions:** drill into project, open approvals, open milestone.
- **Empty:** "No projects seeded yet." **Loading:** skeleton tiles+charts. **Error:** retry panel.
- **Responsive:** KPI 4→2→1 col; charts stack.
- **KPI definitions (every metric has a formula + source; portfolio = aggregation of the same project-level metric, so the two levels never diverge):**

| KPI | Definition | Formula | Data Source | Approved-only? |
|-----|------------|---------|-------------|----------------|
| Total Projects | Count of active projects | `count(Project where isActive)` | Project | n/a |
| Total Initiatives | Count of initiatives (AIPL = 33) | `count(Initiative)` | Initiative | n/a |
| Overall Portfolio Health | Worst-weighted roll-up of project health | majority/worst-case of `Project.health` (OFF_TRACK dominates AT_RISK dominates ON_TRACK) | Project.health | Yes (approved values) |
| Portfolio Progress % | Weighted mean of project progress | `avg(Project.progress)` (optionally weighted by task count) | Project.progress | Yes |
| Project Progress % (per bar) | Single project completion | `Project.progress` (or `done tasks / total tasks ×100` if derived) | Project / Task | Yes |
| Upcoming Milestones | Milestones due within window | `Milestone where dueDate in [now, now+window] and status != ACHIEVED` | Milestone | Yes |
| Open Risks/Issues | RAID of type RISK/ISSUE not closed | `count(RaidItem where type in (RISK,ISSUE) and status != CLOSED)` | RaidItem | Yes |
| Pending Approvals | Items awaiting decision | `count(ApprovalRequest where status in (PENDING,CHANGES_REQUESTED))` | ApprovalRequest | n/a |
| Recent Updates | Latest applied changes | `AuditLog order by createdAt desc limit N` | AuditLog | n/a (applied only) |

- **No demo-as-actual:** KPIs compute only from persisted records. Where a value is a placeholder/demo it is labeled and excluded from "actual" roll-ups (DR-005). Unapproved/proposed changes are **not** counted in health/progress/RAID KPIs — only applied/approved values feed metrics (consistency with Approval Policy).

### 2. Project Portfolio List
- **Purpose:** Compare all projects.
- **Layout:** header + DataTable (or card grid).
- **Components:** DataTable with health badge, progress bar, next milestone, PIC, open RAID count.
- **Filters:** health, PIC, has-pending-approvals.
- **Search:** by project name/code.
- **Data:** code, name, health, progress, next milestone, PIC, RAID counts.
- **Actions:** open project, export Excel.
- **Empty/Loading/Error:** standard.
- **Responsive:** table → stacked cards ≤768px.

### 3. Project Overview
- **Purpose:** Snapshot of one project.
- **Layout:** header (name, code, health, progress) → summary tiles → mini timeline + top RAID + recent decisions.
- **Components:** StatTiles, health badge, progress, mini Gantt, RAID summary, decision summary.
- **Filters:** none (scoped). **Search:** none.
- **Data:** project metadata, health, progress, milestones (next few), top RAID, recent decisions.
- **Actions:** open full workspace, edit health/progress (MEDIUM), generate report.
- **Empty/Loading/Error:** standard.
- **Responsive:** tiles wrap; sections stack.

### 4. Project Detail Workspace
- **Purpose:** Full project management surface.
- **Layout:** header + Tabs: Overview · Tasks · Milestones · RAID · Decisions · Stakeholders · Architecture · Reports.
- **Components:** tab router embedding screens 5–8, 16, etc.; each tab lazy-loads.
- **Filters/Search:** per active tab.
- **Data:** all project-related entities.
- **Actions:** per tab (CRUD with governance).
- **Empty/Loading/Error:** per tab.
- **Responsive:** tabs become a select dropdown ≤768px.

### 5. Task Tracker
- **Purpose:** Manage tasks.
- **Layout:** toolbar + DataTable (optionally Kanban view toggle).
- **Components:** DataTable (title, project/initiative, owner/PIC, status badge, due date, source badge), status quick-edit, dependency chips.
- **Filters:** project, initiative, status, owner, due range, source.
- **Search:** title.
- **Data:** task fields (DATA_MODEL §3).
- **Actions:** create, edit, change status (MEDIUM), delete (HIGH if referenced/approved), set dependencies.
- **Empty:** "No tasks — Add task". **Loading:** row skeletons. **Error:** retry.
- **Responsive:** columns collapse; Kanban → single column.

### 6. Milestone Timeline
- **Purpose:** Milestone + timeline tracking.
- **Layout:** Gantt-style timeline + list below.
- **Components:** timeline bars by project/initiative, status badges, date markers; list table.
- **Filters:** project, initiative, status, date range.
- **Search:** milestone name.
- **Data:** name, project, dueDate, status.
- **Actions:** create, edit date (MEDIUM; HIGH if baseline), change status.
- **Empty/Loading/Error:** standard; timeline shows empty lane.
- **Responsive:** timeline scrolls horizontally in its container; list stacks.

### 7. RAID Register
- **Purpose:** Risks/Issues/Assumptions/Dependencies.
- **Layout:** type tabs/segmented control + DataTable.
- **Components:** DataTable (type, title, severity/likelihood, status, owner, due), severity badges.
- **Filters:** type, severity, status, project, owner.
- **Search:** title/description.
- **Data:** RaidItem fields.
- **Actions:** create, edit, close, delete (HIGH if approved).
- **Empty/Loading/Error:** standard per type.
- **Responsive:** table scroll; segmented → dropdown.

### 8. Decision Log
- **Purpose:** Record/track decisions.
- **Layout:** DataTable + detail drawer.
- **Components:** table (title, status, decidedBy, date), drawer (context, outcome, linked actions/RAID), status badge, lock for approved.
- **Filters:** status, project, date range.
- **Search:** title/context.
- **Data:** Decision fields + linked ActionItems.
- **Actions:** create, edit (HIGH if approved), link actions, set status.
- **Empty/Loading/Error:** standard.
- **Responsive:** drawer full-screen ≤768px.

### 9. Document Repository
- **Purpose:** PDF repository.
- **Layout:** toolbar (upload) + DataTable.
- **Components:** table (fileName, project, period, status badge, pages, uploadedBy, date), row → extraction review.
- **Filters:** project, status, period, date.
- **Search:** fileName.
- **Data:** Document fields.
- **Actions:** upload (→ screen 10), open extraction, delete (HIGH).
- **Empty:** "No documents — Upload PDF". **Loading/Error:** standard.
- **Responsive:** table scroll.

### 10. PDF Upload & Extraction Review
- **Purpose:** Upload PDF + review extracted items with source/page.
- **Layout:** split view — left: PDF/page preview + page nav; right: extracted items + diff.
- **Components:** FileDropzone, page viewer, extracted-item list grouped by type, **DiffView** (extracted vs current), confidence badge, "needs review" flag, per-item Approve/Reject/Edit, source page reference chip.
- **Filters:** item type, needs-review only.
- **Search:** within extracted text.
- **Data:** ExtractedInformation (`pageNumber` *when available*, itemType, parsedPayload, confidence). If the extractor cannot resolve a page, `pageNumber` is null and the source chip reads "page unknown" — never a fabricated number; the parent `documentId` is always retained (DR-003).
- **Actions:** upload+extract (LOW), approve/reject/edit each (MEDIUM; HIGH if baseline), submit approved to apply.
- **Empty:** "Upload a PDF to begin." **Loading:** extracting spinner + progress. **Error:** extraction-failed with retry; invalid file rejected inline.
- **Responsive:** split stacks vertically ≤1024px.

### 11. WhatsApp Progress Inbox
- **Purpose:** Paste + parse WhatsApp updates.
- **Layout:** left: paste textarea + parse button; right: parsed structured updates + diff.
- **Components:** large textarea, Parse action, parsed-item cards (project/initiative, task, PIC, date, status, blockers, risks, actions), confidence meter, missing-field flags, DiffView, Approve/Reject/Edit.
- **Filters:** item type, low-confidence only.
- **Search:** within parsed items.
- **Data:** ProgressUpdate.rawText + parsedPayload.
- **Actions:** paste, parse (LOW), edit, submit proposed (MEDIUM).
- **Empty:** "Paste a WhatsApp conversation to begin." **Loading:** parsing. **Error:** parse-failed with retry; nothing applied.
- **Responsive:** stacks ≤1024px.

### 12. Approval Queue
- **Purpose:** Governance chokepoint.
- **Layout:** list grouped by risk/source/project + detail panel.
- **Components:** request cards (entity, action, risk badge, source ref, requester, time), DiffView (before/after), decision buttons, **explicit-confirm Dialog for HIGH**.
- **Filters:** risk level, source type, project, status.
- **Search:** entity/requester.
- **Data:** ApprovalRequest fields + snapshots.
- **Actions:** approve, reject, request changes, edit-then-approve; HIGH requires typed/explicit confirm.
- **Empty:** "No pending approvals." **Loading/Error:** standard.
- **Responsive:** detail panel → full-screen drawer.

### 13. AI Product Line Consolidated Landscape
- **Purpose:** One consolidated architecture across all 33 initiatives.
- **Layout:** full-canvas React Flow + left filter rail + right detail panel + top controls.
- **Components:** node/edge canvas, grouping by initiative/category, zoom/pan/fit, minimap, legend (confirmed/assumption/placeholder), detail panel, search.
- **Filters:** initiative, node category, confidence.
- **Search:** node label.
- **Data:** ArchitectureNode/Relationship where scope=AIPL_CONSOLIDATED (+ aggregated initiative nodes).
- **Actions:** explore, open initiative map, edit (MEDIUM), export.
- **Empty:** "No landscape elements yet — placeholder canvas." **Loading:** canvas skeleton. **Error:** retry.
- **Responsive:** rails collapse to toggles; canvas fills; controls overlay.

### 14. AI Product Line Initiative Detail
- **Purpose:** Per-initiative detail (AIPL-001..033).
- **Layout:** header (ID monospace, name placeholder, status, progress, confidence) + tabs (Overview · Architecture Map · Tasks · RAID · Decisions · Report).
- **Components:** StatTiles, confidence badge, placeholder notice when name/description not supplied, linked registers.
- **Filters:** per tab. **Search:** per tab.
- **Data:** Initiative fields + linked entities.
- **Actions:** edit fields (MEDIUM), open its map, generate initiative report.
- **Empty:** placeholder initiative clearly labeled "Awaiting data". **Loading/Error:** standard.
- **Responsive:** tabs → dropdown.

### 15. Individual Initiative Architecture Map
- **Purpose:** Surrounding map for one initiative.
- **Layout:** React Flow canvas + detail panel + controls (same pattern as 13, single-initiative scope).
- **Components:** canvas, node/edge CRUD, confidence tags, legend, detail panel, search, export.
- **Filters:** category, confidence. **Search:** node label.
- **Data:** nodes/relationships scope=INITIATIVE, initiativeId=this.
- **Actions:** add/edit/delete node & relationship (MEDIUM), tag confidence, save, export.
- **Empty:** empty canvas + "Add first node". **Loading/Error:** standard.
- **Responsive:** controls overlay; panel → drawer.

### 16. Project Architecture Map
- **Purpose:** Project-level surrounding map (×4 projects).
- **Layout/Components/Actions:** same as screen 15 but scope=PROJECT, projectId=this.
- **Data:** nodes/relationships scope=PROJECT.
- **Empty/Loading/Error/Responsive:** as screen 15.

### 17. PowerPoint Report Builder
- **Purpose:** Build editable PPTX + PDF reports.
- **Layout:** left: report config (type, scope, period, template, data-inclusion); center: slide preview; right: slide outline/edit.
- **Components:** Select (ReportType ×9), scope picker, template picker, data-inclusion toggles (approved vs labeled draft), slide thumbnails, inline text/table edit, chart preview (Recharts), Generate/Preview/Export/Publish.
- **Filters:** scope/period. **Search:** n/a.
- **Data:** Report config + gathered approved data.
- **Actions:** generate (LOW), edit preview (LOW), export PPTX/PDF, **publish/distribute (HIGH, explicit confirm)**.
- **Empty:** "Select a report type to begin." **Loading:** generating. **Error:** generation-failed retry; unapproved data never silently included.
- **Responsive:** 3-pane → stacked tabs ≤1024px.

### 18. Audit Trail
- **Purpose:** Immutable change history.
- **Layout:** DataTable + detail drawer (before/after).
- **Components:** table (time, actor, action, entity, source, approval ref), DiffView drawer, append-only (no edit/delete).
- **Filters:** actor, entity type, source type, date range, risk/approval.
- **Search:** entity id/actor.
- **Data:** AuditLog fields.
- **Actions:** view, export.
- **Empty:** "No audited changes yet." **Loading/Error:** standard.
- **Responsive:** table scroll; drawer full-screen.

### 19. Settings & Integrations
- **Purpose:** Config, approval policy, Excel/SharePoint, credentials, roles.
- **Layout:** section nav + panels: Approval Policy · Excel Import/Export · SharePoint/Graph (readiness) · Integrations status · Users & Roles.
- **Components:** policy toggles (autoApply map), Excel import dropzone + export button + last-import/export metadata, integration status badges (NOT_CONNECTED default), credential fields (write-only, env-backed), role table.
- **Filters:** none. **Search:** users.
- **Data:** IntegrationConfiguration, policy config, users.
- **Actions:** change policy (HIGH), Excel import (MEDIUM)/export (LOW), test connection (real only), manage users/roles (ADMIN).
- **Empty/Loading/Error:** standard; integration shows "Not connected — no simulated sync".
- **Responsive:** section nav → top tabs.
