# Project Charter

**Project Name:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Document Type:** Project Charter
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05
**Status:** Awaiting approval (Step 2 of execution protocol)

---

## 1. Purpose

The IT Business Partner Workspace is a centralized command center for managing a portfolio of enterprise projects. It unifies project execution, stakeholder coordination, progress monitoring, decision-making, architecture landscape management, and management reporting into a single intelligence platform.

The platform is designed for an IT Business Partner / transformation function that must maintain an accurate, auditable, single source of truth across multiple concurrent programs — and must be able to produce executive-grade reporting on demand.

---

## 2. Business Objectives

| ID | Objective |
|----|-----------|
| BO-1 | Provide a single consolidated view of the project portfolio and its health. |
| BO-2 | Reduce manual effort in capturing progress from PDF reports and WhatsApp updates while keeping a human in the loop. |
| BO-3 | Maintain an accurate, auditable record of tasks, milestones, RAID items, decisions, and action items. |
| BO-4 | Visualize the architecture and surrounding landscape of each project and of all 33 AI Product Line initiatives. |
| BO-5 | Generate editable, executive-grade PowerPoint and PDF reporting from live data. |
| BO-6 | Enforce controlled autonomy and data governance so that no approved data is overwritten without explicit human approval. |
| BO-7 | Keep the data model portable for future enterprise database and Microsoft 365 integration. |

---

## 3. Target Users

| User Role | Description | Primary Need |
|-----------|-------------|--------------|
| IT Business Partner | Owns the portfolio relationship with the business. | Portfolio oversight, reporting, decisions. |
| Project / Program Manager | Runs individual projects and initiatives. | Task, milestone, RAID, progress management. |
| Transformation Analyst | Processes incoming progress, documents, and updates. | Document extraction, WhatsApp parsing, proposing updates. |
| Architect | Maintains the architecture landscape. | Architecture map editing, dependency mapping. |
| Reviewer / Approver | Approves medium/high-risk changes. | Approval queue, audit trail. |
| Executive / Stakeholder (read) | Consumes status and reports. | Dashboards and generated reports. |

> Note: Role names above are design placeholders. Final roles and permissions are confirmed in Step 4 (Security & Access Control).

---

## 4. Primary Use Cases

1. Monitor overall portfolio health from a single dashboard.
2. Drill into a project to manage tasks, milestones, RAID, decisions, stakeholders.
3. Upload a PDF progress report; review extracted information with source/page traceability; approve proposed updates.
4. Paste a WhatsApp conversation; review parsed structured updates; approve proposed updates.
5. Route medium/high-risk changes through an approval queue with full audit trail.
6. View and edit the architecture landscape at project level, per-initiative, and as a consolidated AI Product Line landscape.
7. Generate and preview an editable PowerPoint / PDF report, then export.
8. Import/export portfolio master data via Excel.

---

## 5. Application Modules

| Module | Covered By |
|--------|-----------|
| Project Portfolio Management | Portfolio dashboard, project overview, progress, milestones, tasks, dependencies, timeline, health, RAID, decisions, action items, stakeholders. |
| Document Intelligence | PDF upload, extraction, comparison, proposed updates, source/page reference, human review. |
| WhatsApp Progress Inbox | Text paste, parsing, confidence/missing-info detection, proposed updates. |
| Architecture & Surrounding Landscape | Interactive maps, project-level, 33 initiative maps, consolidated AI Product Line landscape. |
| Management Reporting | Editable PPTX generation, templates, PDF preview/export. |
| Centralized Workspace | Dashboard, project workspace, task tracker, document repository, progress inbox, approval queue, decision log, RAID register, milestone tracker, architecture workspace, reporting center, audit history, settings & integrations. |
| Data Governance & Autonomy | Low/Medium/High risk classification, approval policy, audit trail. |

---

## 6. Project Context — Managed Projects

The platform manages four primary projects:

| Project | Code | Notes |
|---------|------|-------|
| Master Data Management | MDM | — |
| New Data Lakehouse | NDL | — |
| AI Product Line | AIPL | Contains **exactly 33 initiatives**, IDs `AIPL-001` to `AIPL-033`. |
| Mandiri Melesat | MM | — |

**AI Product Line rules:**
- Exactly 33 initiative records must exist.
- IDs are `AIPL-001` … `AIPL-033`, unique.
- Initiative names and descriptions are **not to be invented** — placeholders are used until real data is supplied.
- One consolidated AI Product Line landscape plus one individual architecture/surrounding map per initiative.

---

## 7. Non-Functional Requirements (Summary)

| Category | Requirement |
|----------|-------------|
| Performance | Dashboard and list views load within a reasonable interactive time on a desktop browser. |
| Scalability | Data model supports growth beyond the initial four projects / 33 initiatives. |
| Portability | Local dev DB (SQLite via Prisma) portable to enterprise RDBMS without model rewrite. |
| Auditability | All medium/high-risk data changes produce an immutable audit log entry. |
| Security | Role-based access control; no credentials in source; approval gating for high-risk actions. |
| Usability | Premium enterprise command-center UI; high information density, desktop-first, responsive. |
| Traceability | Every externally sourced update retains its source document/text and reference. |
| Reliability | Honest status reporting — never claim an action done when only proposed. |

---

## 8. Data Governance Requirements

Controlled autonomy with three risk categories:

- **LOW RISK** (extract, draft summaries, classify, prepare proposed updates, draft reports) — may run automatically but output is a proposal.
- **MEDIUM RISK** (update task status, change milestone dates, modify progress, update health, create/modify architecture relationships) — require review/approval per configurable policy.
- **HIGH RISK** (delete data, overwrite approved records, change ownership/PIC, change approved baselines, publish/distribute reports, change integration credentials/permissions) — always require explicit human approval.

Core rule: **Never claim an action completed when it has only been proposed.**

---

## 9. Security Requirements (Summary)

- Role-based access control (RBAC).
- No real credentials stored in source code; environment variables only.
- Approval gating for medium/high-risk operations.
- Immutable audit trail for sensitive changes.
- External integrations must not be represented as connected unless actually tested with valid credentials.

Detailed in Step 4 (`SECURITY_AND_ACCESS_CONTROL.md`).

---

## 10. Integration Requirements (Summary)

- Excel import/export as the initial master-data exchange mechanism.
- Designed for future Microsoft Graph / SharePoint integration — but no simulated synchronization.
- n8n optional; not a mandatory dependency for the first working version.
- Claude Cowork is an operator/dev environment, not an API endpoint; any future Claude API use is a separate optional integration.

---

## 11. Initial Scope (In-Scope)

- Web application with the modules listed in Section 5.
- Local persistent database with the four projects and 33 placeholder AI Product Line initiatives.
- PDF upload + text/table extraction with source/page traceability (human-reviewed).
- WhatsApp text-paste parsing (human-reviewed).
- Approval workflow + audit trail.
- Interactive architecture maps (project-level, 33 initiative, 1 consolidated).
- Editable PowerPoint generation + PDF preview/export.
- Excel import/export.
- RBAC and configurable approval policy.

---

## 12. Out of Scope (Initial Version)

- Direct WhatsApp API integration.
- Live SharePoint / Microsoft Graph synchronization (readiness only; no live sync without valid credentials).
- Mandatory n8n automation.
- Claude API live calls (designed as optional future integration only).
- Mobile-first / native mobile apps (desktop-first web is the target).
- Fabricated project data, initiative names, stakeholders, or architecture details.

---

## 13. Constraints

| ID | Constraint |
|----|-----------|
| C-1 | No invented project data; placeholders where data is unavailable. |
| C-2 | Approved data must not be changed without explicit approval and audit trail. |
| C-3 | Working, runnable application prioritized over static mockups. |
| C-4 | Local-first database; portable model for future enterprise DB. |
| C-5 | No credentials in source code. |
| C-6 | External integrations only represented as working when actually tested. |
| C-7 | Exactly 33 AI Product Line initiatives, IDs AIPL-001..AIPL-033. |

---

## 14. Assumptions

| ID | Assumption |
|----|-----------|
| A-1 | Node.js LTS and a package manager will be available before scaffold (Step 7). |
| A-2 | Initial deployment target is local development; production deployment defined later. |
| A-3 | Real project data (names, progress, stakeholders, architecture) will be provided incrementally by the user. |
| A-4 | A single organization/tenant for the initial version (multi-tenant out of scope). |
| A-5 | SQLite via Prisma is acceptable for the local development database. |

---

## 15. Success Criteria

- All four projects and exactly 33 AI Product Line initiatives persist and are retrievable.
- Portfolio dashboard, project workspace, and core registers (tasks, milestones, RAID, decisions) function with real persistence.
- PDF and WhatsApp ingestion produce reviewable proposed updates with source traceability — never auto-applied to approved baselines.
- Approval workflow and audit trail enforce the governance policy.
- Architecture maps render and are editable for all required scopes.
- Editable PPTX and PDF reports are generated from live data.
- No fabricated data presented as real.
