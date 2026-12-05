# User Workflows

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

This document describes the end-to-end user workflows. Each workflow lists actor(s), trigger, steps, governance/approval touchpoints, and the audit outcome. Step references (FR-*) map to `REQUIREMENTS.md`.

**Governance legend:** LOW = proposal/draft only · MEDIUM = requires review · HIGH = requires explicit approval.

---

## A. Portfolio Monitoring Workflow

**Actor:** IT Business Partner, Executive (read), Project Manager
**Trigger:** User opens the application / Dashboard.
**Governance:** Read-only (no approval).

1. User lands on the **Executive Portfolio Dashboard**.
2. System aggregates across the 4 projects + 33 AIPL initiatives: total projects, total initiatives, overall health, progress overview, upcoming milestones, open risks/issues, pending approvals, recent updates. *(FR-PPM-003)*
3. User filters by project, health status, or time window.
4. User drills into a project card → **Project Overview** → **Project Detail Workspace**.
5. User reviews project health, progress, milestone timeline, RAID, decisions.

**Outcome:** No data change. Navigation only.

---

## B. Project Progress Update Workflow (Manual)

**Actor:** Project Manager, Transformation Analyst
**Trigger:** User edits a task, milestone, progress value, or health status directly in the workspace.
**Governance:** MEDIUM (status/date/progress/health changes require review per policy).

1. User opens **Project Detail Workspace** → selects a task / milestone / progress field.
2. User enters the new value.
3. System classifies the change:
   - If the record is **not an approved baseline** and policy permits → change applies, audit entry written.
   - If the record **is an approved baseline / milestone date / health** → change becomes a **proposed change** routed to the Approval Queue. *(FR-GOV-003, FR-GOV-008)*
4. Reviewer approves/rejects in the Approval Queue.
5. On approval → change applied, audit entry written (who/what/when/before/after/source). *(FR-GOV-006)*

**Outcome:** Change applied only after policy is satisfied. Never reported as done while pending.

---

## C. PDF Upload & Extraction Workflow

**Actor:** Transformation Analyst
**Trigger:** User uploads a PDF progress tracker/report.
**Governance:** Extraction = LOW (proposal). Applying changes = MEDIUM/HIGH per target record.

1. User opens **PDF Upload & Extraction Review** → uploads a PDF. System validates file type/size. *(FR-DOC-001)*
2. System extracts text + relevant tables. *(FR-DOC-002)*
3. System identifies target **project** and **reporting period** (user confirms if ambiguous). *(FR-DOC-003)*
4. System extracts milestones, tasks, status, progress, risks, issues, dates, decisions, action items — each tagged with **source document + page reference**. *(FR-DOC-004, FR-DOC-005)*
5. System compares extracted items vs existing records and shows a **diff** (new / changed / conflicting). *(FR-DOC-006)*
6. Ambiguous or conflicting items are flagged **"needs review."** *(FR-DOC-008)*
7. For each proposed change, user chooses **Approve / Reject / Edit**. *(FR-DOC-009)*
8. Approved changes are applied; approved baselines require explicit approval. *(FR-DOC-007)*
9. Audit log entry written with source doc + page. *(FR-DOC-010)*

**Outcome:** Approved data is never silently overwritten. Document stored in **Document Repository** with its extracted items.

---

## D. WhatsApp Paste & Parsing Workflow

**Actor:** Transformation Analyst, Project Manager
**Trigger:** User pastes WhatsApp text into the Progress Inbox.
**Governance:** Parsing = LOW (proposal). Applying = MEDIUM per target record.

1. User opens **WhatsApp Progress Inbox** → pastes conversation / update text. *(FR-WA-001)*
2. System parses messages into structured records. *(FR-WA-002)*
3. System extracts project/initiative, task, PIC, date, status, blockers, risks, action items. *(FR-WA-003)*
4. System flags uncertain or missing fields with a **confidence indicator**. *(FR-WA-004)*
5. System compares parsed updates vs current records (diff). *(FR-WA-005)*
6. Proposed changes enter the **Approval Queue**. *(FR-WA-006)*
7. Reviewer approves/rejects/edits.
8. Approved changes applied; **source text** + audit trail recorded. *(FR-WA-007)*

**Outcome:** No live WhatsApp API used. Human-reviewed structured updates only.

---

## E. Human Approval Workflow

**Actor:** Reviewer / Approver
**Trigger:** A MEDIUM/HIGH-risk change enters the Approval Queue (from manual edit, PDF, WhatsApp, Excel import, architecture edit, report publish).
**Governance:** MEDIUM = review · HIGH = explicit approval.

1. Reviewer opens **Approval Queue**; sees pending items grouped by risk, source, and project.
2. Each item shows: requested change, **before/after values**, source (manual/PDF+page/WhatsApp text/Excel), requester, risk level.
3. Reviewer chooses **Approve / Reject / Request changes / Edit then approve**.
4. HIGH-risk items (delete approved data, overwrite baseline, change PIC/ownership, publish report, change credentials) require explicit confirmation. *(FR-GOV-004)*
5. On decision → change applied or discarded; **audit log** entry written. *(FR-GOV-006)*

**Outcome:** Single chokepoint enforcing governance. Status honestly reflects pending vs applied.

---

## F. Task & Milestone Management Workflow

**Actor:** Project Manager
**Trigger:** User manages tasks/milestones within a project.
**Governance:** Create/edit = MEDIUM (status/date) · Delete of referenced/approved = HIGH.

1. User opens **Task Tracker** or **Milestone Timeline** within a project.
2. User creates/edits a task (title, owner/PIC, status, due date, dependencies) or milestone (name, date, status). *(FR-PPM-006, FR-PPM-007, FR-PPM-008)*
3. Status changes and milestone date changes route through review per policy.
4. Deleting a task/milestone that is **referenced** (dependency, decision, report) or **approved** requires explicit confirmation. *(FR-GOV-008)*
5. Audit entry written for each change.

**Outcome:** Timeline and task state stay consistent and auditable.

---

## G. RAID & Decision Management Workflow

**Actor:** Project Manager, IT Business Partner
**Trigger:** User records/updates a Risk, Issue, Assumption, Dependency, Decision, or Action Item.
**Governance:** Create/edit = MEDIUM · Delete approved = HIGH.

1. User opens **RAID Register** or **Decision Log** within a project.
2. User adds/edits an item (RAID: category, description, owner, severity/likelihood, status; Decision: title, context, outcome, owner, date, status; Action: description, owner, due date, status). *(FR-PPM-011, FR-PPM-012, FR-PPM-013)*
3. Edits to approved decisions become proposed changes for approval.
4. Audit entry written.

**Outcome:** Decisions and RAID are traceable; approved decisions protected.

---

## H. Architecture Map Editing Workflow

**Actor:** Architect
**Trigger:** User edits a project, initiative, or consolidated architecture map.
**Governance:** View = LOW · Add/edit/delete node or relationship = MEDIUM.

1. User opens **Architecture Workspace** → selects scope (project map / one of 33 initiative maps / consolidated AIPL landscape). *(FR-ARC-002, FR-ARC-003, FR-ARC-004)*
2. User adds/edits/deletes nodes (systems, apps, DBs, APIs, integrations, infra, vendors) and relationships (data flows, dependencies). *(FR-ARC-005, FR-ARC-006)*
3. User tags each element **Confirmed / Assumption / Placeholder**. *(FR-ARC-007)*
4. Changes route through review per policy; approved on the Approval Queue.
5. Map state saved to DB; reloads on next open. *(FR-ARC-008)*
6. Audit entry written.

**Outcome:** Landscape evolves with clear provenance; nothing fabricated. *(FR-ARC-010)*

---

## I. PowerPoint / PDF Generation Workflow

**Actor:** IT Business Partner, Project Manager
**Trigger:** User generates a management report.
**Governance:** Generate/preview = LOW · Publish/distribute = HIGH.

1. User opens **PowerPoint Report Builder** → selects report type (one of 9). *(FR-RPT-004)*
2. User selects scope (portfolio / project / initiative / period) and template.
3. System generates slides with **native editable** text, shapes, tables, charts — never flattened images. *(FR-RPT-001, FR-RPT-002)*
4. Report includes only approved data unless user explicitly includes labeled draft data. *(FR-RPT-008)*
5. User **previews** and edits content before export. *(FR-RPT-006)*
6. User exports PPTX and/or PDF. *(FR-RPT-007)*
7. **Publishing/distributing** the report requires explicit approval (HIGH). *(FR-RPT-009)*

**Outcome:** Editable deliverables from live data; distribution gated.

---

## J. Excel / SharePoint Import-Export Workflow

**Actor:** Transformation Analyst, IT Business Partner
**Trigger:** User imports or exports master data.
**Governance:** Export = LOW · Import = MEDIUM (review diff) · Credential change = HIGH.

1. User opens **Settings & Integrations** → Excel import/export.
2. **Export:** system produces an Excel file of selected master data; last-export time/file recorded. *(FR-INT-002, FR-INT-003)*
3. **Import:** user uploads an Excel file → system validates, shows a **diff** vs current records → proposed changes enter Approval Queue. *(FR-INT-001)*
4. On approval → applied; last-import time, file name, version recorded. *(FR-INT-003)*
5. **SharePoint / Microsoft Graph:** readiness only. Sync is **never simulated**; without valid credentials the UI shows "not connected." *(FR-INT-004, FR-INT-005)*

**Outcome:** Reliable manual exchange now; portable to live integration later without faking sync.

---

## Cross-Cutting: Audit Trail

Every MEDIUM/HIGH-risk change — regardless of workflow — writes an immutable audit entry: actor, action, entity, before value, after value, timestamp, source (manual / PDF+page / WhatsApp text / Excel file / architecture edit), and approval reference. *(FR-GOV-006, FR-WS-012)*
