# Information Architecture

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

Defines the navigation structure and, per module, its purpose, main screen, user actions, data displayed, related modules, and permission requirements.

---

## 1. Navigation Structure

```
Overview (Dashboard)
Portfolio
Projects
  ├─ Master Data Management (MDM)
  ├─ New Data Lakehouse (NDL)
  ├─ AI Product Line (AIPL)
  │    ├─ Consolidated Landscape
  │    └─ Initiatives
  │         ├─ AIPL-001
  │         ├─ AIPL-002
  │         ├─ …
  │         └─ AIPL-033
  └─ Mandiri Melesat (MM)
Tasks
Milestones
Progress Inbox        (WhatsApp paste)
Documents             (PDF repository + extraction review)
RAID Register
Decision Log
Architecture
  ├─ Project Maps (4)
  ├─ AIPL Initiative Maps (33)
  └─ AIPL Consolidated Landscape
Approvals             (Approval Queue — badge with pending count)
Reports               (Reporting Center / PPTX + PDF builder)
Audit Trail
Settings & Integrations
```

**Navigation rationale / improvements over the baseline example:**
- **Projects** is a parent group; each of the 4 projects is a child. AIPL expands to *Consolidated Landscape* + *Initiatives (001–033)*, matching the requirement for one consolidated landscape and 33 individual records.
- **Progress Inbox** = the WhatsApp paste module; **Documents** = the PDF repository + extraction review. Kept as distinct top-level entries because they are high-frequency intake points.
- **Approvals** carries a live badge (pending count) because it is the governance chokepoint.
- **Architecture** groups the three map scopes so users navigate by scope, not by hunting.
- Global **top bar**: search, active-project context, notifications, pending-approvals badge, user/role menu.
- Persistent **left sidebar** for the tree above; **top navigation** for global actions. *(FR-WS-014)*

---

## 2. Module Reference

Permission values: `View` (all roles) · `Edit (MEDIUM)` (edit routed to review) · `Approve/HIGH` (reviewer/approver only).

### 2.1 Overview (Dashboard)
- **Purpose:** Executive single view of portfolio health.
- **Main screen:** Executive Portfolio Dashboard.
- **Actions:** Filter (project/health/period), drill into project, open pending approvals.
- **Data:** Total projects, total initiatives, overall health, progress overview, upcoming milestones, open risks/issues, pending approvals, recent updates.
- **Related:** Portfolio, Projects, Approvals, Milestones.
- **Permission:** View.

### 2.2 Portfolio
- **Purpose:** Compare all projects side by side.
- **Main screen:** Project Portfolio List.
- **Actions:** Sort/filter, open project, compare health/progress.
- **Data:** Per-project health, progress %, open RAID counts, next milestone, PIC.
- **Related:** Overview, Projects.
- **Permission:** View.

### 2.3 Projects (per project: MDM, NDL, AIPL, MM)
- **Purpose:** Full project workspace.
- **Main screen:** Project Detail Workspace (overview + tabs: Tasks, Milestones, RAID, Decisions, Stakeholders, Architecture, Reports).
- **Actions:** Edit progress/health, manage tasks/milestones/RAID/decisions/stakeholders, open architecture, generate report.
- **Data:** Project metadata, health, progress, timeline, RAID, decisions, action items, stakeholders.
- **Related:** Tasks, Milestones, RAID, Decision Log, Architecture, Reports.
- **Permission:** View; Edit (MEDIUM); baseline/PIC changes Approve/HIGH.

### 2.4 AI Product Line → Consolidated Landscape
- **Purpose:** One consolidated architecture landscape across all 33 initiatives.
- **Main screen:** AIPL Consolidated Landscape map.
- **Actions:** Explore nodes/relationships, filter by initiative, open an initiative map.
- **Data:** Aggregated systems/apps/data flows/dependencies/vendors across initiatives (confirmed/assumption/placeholder tags).
- **Related:** AIPL initiative maps, Architecture.
- **Permission:** View; Edit (MEDIUM).

### 2.5 AI Product Line → Initiatives (AIPL-001 … AIPL-033)
- **Purpose:** Per-initiative detail and its own surrounding map.
- **Main screen:** AI Product Line Initiative Detail (+ Individual Initiative Architecture Map).
- **Actions:** View/edit initiative fields (placeholder until real data), edit its architecture map, generate initiative report.
- **Data:** Initiative ID (AIPL-0xx), name/description (placeholder), status, progress, owner, linked RAID/decisions/tasks, architecture map.
- **Related:** Consolidated Landscape, Architecture, Reports, Tasks, RAID.
- **Permission:** View; Edit (MEDIUM).

### 2.6 Tasks
- **Purpose:** Cross-project / per-project task tracking.
- **Main screen:** Task Tracker.
- **Actions:** Create/edit/delete tasks, set status/owner/due/dependencies, filter by project.
- **Data:** Task title, project/initiative, owner/PIC, status, due date, dependencies.
- **Related:** Projects, Milestones, Approvals, Audit.
- **Permission:** View; Edit (MEDIUM); delete referenced/approved Approve/HIGH.

### 2.7 Milestones
- **Purpose:** Milestone and timeline tracking.
- **Main screen:** Milestone Timeline (Gantt-style).
- **Actions:** Create/edit milestones, adjust dates, view timeline.
- **Data:** Milestone name, project, date, status, dependencies.
- **Related:** Tasks, Projects, Reports.
- **Permission:** View; date change Edit (MEDIUM); baseline change Approve/HIGH.

### 2.8 Progress Inbox (WhatsApp)
- **Purpose:** Paste and parse WhatsApp progress updates.
- **Main screen:** WhatsApp Progress Inbox.
- **Actions:** Paste text, run parse, review structured updates + confidence, submit proposed changes.
- **Data:** Parsed project/initiative, task, PIC, date, status, blockers, risks, actions; confidence; source text.
- **Related:** Approvals, Tasks, RAID, Audit.
- **Permission:** View; parse LOW; apply Edit (MEDIUM).

### 2.9 Documents (PDF)
- **Purpose:** PDF repository + extraction review.
- **Main screen:** Document Repository + PDF Upload & Extraction Review.
- **Actions:** Upload PDF, view extraction, review diff, approve/reject/edit proposed changes.
- **Data:** Document list (name, date, project, period), extracted items with source page, diff vs records.
- **Related:** Approvals, Projects, Tasks, Milestones, RAID, Decision Log, Audit.
- **Permission:** View; upload/extract LOW; apply Edit (MEDIUM).

### 2.10 RAID Register
- **Purpose:** Manage Risks, Issues, Assumptions, Dependencies.
- **Main screen:** RAID Register.
- **Actions:** Create/edit/close items, filter by project/category/severity.
- **Data:** Category, description, owner, severity/likelihood, status, linked project.
- **Related:** Projects, Decision Log, Reports.
- **Permission:** View; Edit (MEDIUM); delete approved Approve/HIGH.

### 2.11 Decision Log
- **Purpose:** Record and track decisions.
- **Main screen:** Decision Log.
- **Actions:** Create/edit decisions, link to projects/RAID, track status.
- **Data:** Title, context, outcome, owner, date, status, linked items.
- **Related:** RAID, Projects, Reports, Audit.
- **Permission:** View; Edit (MEDIUM); change approved decision Approve/HIGH.

### 2.12 Architecture
- **Purpose:** Interactive landscape maps at three scopes.
- **Main screen:** Architecture Workspace (Project Maps / AIPL Initiative Maps / AIPL Consolidated).
- **Actions:** Add/edit/delete nodes & relationships, tag confirmed/assumption/placeholder, zoom/pan/search/group, detail panel, export.
- **Data:** Nodes (systems/apps/DBs/APIs/integrations/infra/vendors), relationships (data flows/dependencies), tags, scope.
- **Related:** Projects, AIPL, Reports, Approvals, Audit.
- **Permission:** View; Edit (MEDIUM).

### 2.13 Approvals
- **Purpose:** Governance chokepoint for MEDIUM/HIGH changes.
- **Main screen:** Approval Queue.
- **Actions:** Approve/reject/request-changes/edit-then-approve; explicit confirm for HIGH.
- **Data:** Pending items grouped by risk/source/project; before/after; requester; source reference.
- **Related:** All modules producing changes; Audit.
- **Permission:** Approve/HIGH (reviewer/approver); others View.

### 2.14 Reports (Reporting Center)
- **Purpose:** Build editable PPTX + PDF reports.
- **Main screen:** PowerPoint Report Builder.
- **Actions:** Select report type/scope/template, generate, preview, edit, export PPTX/PDF; publish (HIGH).
- **Data:** Report type, scope, period, template, generated slide content (native editable).
- **Related:** Portfolio, Projects, Milestones, RAID, Decision Log, Architecture, Audit.
- **Permission:** View; generate/preview LOW; publish/distribute Approve/HIGH.

### 2.15 Audit Trail
- **Purpose:** Immutable history of sensitive changes.
- **Main screen:** Audit Trail.
- **Actions:** Search/filter by actor/entity/date/source, view before/after.
- **Data:** Actor, action, entity, before/after, timestamp, source, approval reference.
- **Related:** All modules.
- **Permission:** View (append-only; no edit/delete).

### 2.16 Settings & Integrations
- **Purpose:** Configuration, approval policy, Excel/SharePoint, credentials.
- **Main screen:** Settings & Integrations.
- **Actions:** Configure approval policy, Excel import/export, view integration status, manage credentials.
- **Data:** Approval policy, integration connection status ("not connected" until tested), import/export metadata, roles.
- **Related:** Approvals, Audit, all intake modules.
- **Permission:** View; policy/credential changes Approve/HIGH.

---

## 3. Entity-to-Module Map (orientation)

| Entity | Primary Module(s) |
|--------|-------------------|
| Project, Initiative | Projects, Portfolio, Overview |
| Task, ActionItem | Tasks, Project Detail |
| Milestone | Milestones, Project Detail |
| Risk/Issue/Assumption/Dependency | RAID Register |
| Decision | Decision Log |
| Stakeholder, ProjectAssignment | Project Detail (Stakeholders tab) |
| Document, ExtractedInformation | Documents |
| ProgressUpdate (WhatsApp) | Progress Inbox |
| ArchitectureNode / Relationship | Architecture |
| ApprovalRequest | Approvals |
| AuditLog | Audit Trail |
| Report | Reports |
| IntegrationConfiguration | Settings & Integrations |

*(Full entity definitions and relationships are produced in Step 4.)*
