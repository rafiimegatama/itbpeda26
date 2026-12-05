# Requirements Specification

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

This document enumerates functional and non-functional requirements. Each requirement has a stable ID used in `REQUIREMENT_TRACEABILITY.md`.

**Priority legend:** MUST (mandatory for first working version) · SHOULD (important, not blocking) · COULD (desirable) · FUTURE (deferred).

**Module prefixes:**
`PPM` Project Portfolio Management · `DOC` Document Intelligence · `WA` WhatsApp Inbox · `ARC` Architecture · `RPT` Reporting · `WS` Workspace · `GOV` Governance/Autonomy · `SEC` Security/Access · `INT` Integration · `NFR` Non-Functional.

---

## 1. Project Portfolio Management (PPM)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-PPM-001 | Maintain the four primary projects: MDM, New Data Lakehouse, AI Product Line, Mandiri Melesat. | MUST |
| FR-PPM-002 | AI Product Line contains exactly 33 initiatives with unique IDs AIPL-001..AIPL-033. | MUST |
| FR-PPM-003 | Portfolio dashboard summarizing all projects (counts, health, progress, milestones, risks, approvals, recent updates). | MUST |
| FR-PPM-004 | Project overview screen per project. | MUST |
| FR-PPM-005 | Progress tracking (percentage / status per project and initiative). | MUST |
| FR-PPM-006 | Milestone tracking with dates and status. | MUST |
| FR-PPM-007 | Task management (CRUD) with status, owner/PIC, due date. | MUST |
| FR-PPM-008 | Task and project dependencies. | SHOULD |
| FR-PPM-009 | Timeline / Gantt visualization. | SHOULD |
| FR-PPM-010 | Project health indicator (e.g., On Track / At Risk / Off Track). | MUST |
| FR-PPM-011 | RAID register: Risks, Issues, Assumptions, Dependencies. | MUST |
| FR-PPM-012 | Decision log. | MUST |
| FR-PPM-013 | Action items tracker. | MUST |
| FR-PPM-014 | Stakeholder management and project assignments. | MUST |
| FR-PPM-015 | Per-initiative detail for AI Product Line initiatives. | MUST |

---

## 2. Document Intelligence (DOC)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-DOC-001 | Upload PDF progress tracker / report; validate file. | MUST |
| FR-DOC-002 | Extract text and relevant tables from the PDF. | MUST |
| FR-DOC-003 | Identify project and reporting period. | MUST |
| FR-DOC-004 | Extract milestones, tasks, status, progress, risks, issues, dates, decisions, action items. | MUST |
| FR-DOC-005 | Retain source document and page reference for each extracted item. | MUST |
| FR-DOC-006 | Compare extracted information against existing records. | MUST |
| FR-DOC-007 | Propose updates rather than overwriting approved data. | MUST |
| FR-DOC-008 | Require human review for ambiguous or conflicting information. | MUST |
| FR-DOC-009 | Allow user to approve, reject, or edit proposed changes. | MUST |
| FR-DOC-010 | Apply approved changes and write an audit log entry. | MUST |

---

## 3. WhatsApp Progress Inbox (WA)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-WA-001 | Provide a text-paste interface for WhatsApp conversations / progress updates. | MUST |
| FR-WA-002 | Parse messages into structured updates. | MUST |
| FR-WA-003 | Identify project name, initiative, task, PIC, date, status, blockers, risks, action items. | MUST |
| FR-WA-004 | Identify uncertain or missing information and show confidence. | MUST |
| FR-WA-005 | Compare parsed updates against current records. | MUST |
| FR-WA-006 | Submit proposed changes for human review/approval. | MUST |
| FR-WA-007 | Apply approved changes; record source text and audit trail. | MUST |
| FR-WA-008 | No direct WhatsApp API integration in the initial version. | MUST |

---

## 4. Architecture & Surrounding Landscape (ARC)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-ARC-001 | Dynamic interactive architecture map (nodes, relationships, grouping, zoom, pan, detail panel). | MUST |
| FR-ARC-002 | Project-level surrounding map for each of the four projects. | MUST |
| FR-ARC-003 | Individual surrounding map for each of the 33 AI Product Line initiatives. | MUST |
| FR-ARC-004 | One consolidated AI Product Line architecture landscape. | MUST |
| FR-ARC-005 | Represent systems, applications, databases, APIs, integrations, data flows, infrastructure, vendors, dependencies. | MUST |
| FR-ARC-006 | Add / edit / delete nodes and relationships, subject to approval policy. | MUST |
| FR-ARC-007 | Distinguish confirmed information from assumptions and placeholders. | MUST |
| FR-ARC-008 | Save and reload architecture state from the database. | MUST |
| FR-ARC-009 | Export architecture information where feasible. | SHOULD |
| FR-ARC-010 | Do not invent systems, vendors, interfaces, or infrastructure details. | MUST |

---

## 5. Management Reporting (RPT)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-RPT-001 | Generate editable PowerPoint (PPTX) presentations with native text, shapes, tables, charts. | MUST |
| FR-RPT-002 | Do not generate presentations as screenshots or flattened images. | MUST |
| FR-RPT-003 | Reusable slide templates with consistent corporate visual style. | MUST |
| FR-RPT-004 | Report types: Executive Portfolio Overview, Project Status, Project Progress, Milestone & Timeline, RAID, Decision & Action Tracker, Architecture Landscape, AI Product Line Consolidated Overview, Individual Initiative Report. | MUST |
| FR-RPT-005 | Include date and reporting-period labels and data-source references where relevant. | SHOULD |
| FR-RPT-006 | Preview content before export; allow editing before final export. | MUST |
| FR-RPT-007 | PDF preview / export. | MUST |
| FR-RPT-008 | Never silently include unapproved data in a report. | MUST |
| FR-RPT-009 | Publishing/distributing a report is a HIGH-risk action requiring explicit approval. | MUST |

---

## 6. Centralized Workspace (WS)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-WS-001 | Dashboard (overview). | MUST |
| FR-WS-002 | Project workspace. | MUST |
| FR-WS-003 | Task tracker. | MUST |
| FR-WS-004 | Document repository. | MUST |
| FR-WS-005 | Progress inbox. | MUST |
| FR-WS-006 | Approval queue. | MUST |
| FR-WS-007 | Decision log. | MUST |
| FR-WS-008 | RAID register. | MUST |
| FR-WS-009 | Milestone tracker. | MUST |
| FR-WS-010 | Architecture workspace. | MUST |
| FR-WS-011 | Reporting center. | MUST |
| FR-WS-012 | Audit history. | MUST |
| FR-WS-013 | Settings and integrations. | MUST |
| FR-WS-014 | Persistent sidebar + top navigation across all modules. | MUST |

---

## 7. Data Governance & Autonomy (GOV)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-GOV-001 | Classify operations as LOW / MEDIUM / HIGH risk. | MUST |
| FR-GOV-002 | LOW-risk operations produce proposals/drafts, not committed changes to approved data. | MUST |
| FR-GOV-003 | MEDIUM-risk operations require review/approval per configurable policy. | MUST |
| FR-GOV-004 | HIGH-risk operations always require explicit human approval. | MUST |
| FR-GOV-005 | Never claim an action completed when it has only been proposed. | MUST |
| FR-GOV-006 | Every medium/high-risk data change produces an immutable audit log entry (who, what, when, before/after, source). | MUST |
| FR-GOV-007 | Approval policy is configurable (which operations require which approval). | SHOULD |
| FR-GOV-008 | Do not delete or change approved data without explicit approval. | MUST |

---

## 8. Security & Access Control (SEC)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-SEC-001 | Role-based access control. | MUST |
| FR-SEC-002 | No real credentials in source code; env vars only. | MUST |
| FR-SEC-003 | Authentication for application access. | SHOULD |
| FR-SEC-004 | Permission checks on medium/high-risk operations. | MUST |
| FR-SEC-005 | Audit log is append-only / tamper-evident. | SHOULD |
| FR-SEC-006 | Integration credentials managed as HIGH-risk and never exposed client-side. | MUST |

---

## 9. Integration (INT)

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-INT-001 | Excel import of master data. | MUST |
| FR-INT-002 | Excel export of master data. | MUST |
| FR-INT-003 | Show last import/export time, source file name, and version where available. | SHOULD |
| FR-INT-004 | Microsoft Graph / SharePoint integration readiness (design only; no simulated sync). | FUTURE |
| FR-INT-005 | Never simulate a successful synchronization. | MUST |
| FR-INT-006 | n8n as optional future extension, not a mandatory dependency. | FUTURE |
| FR-INT-007 | Claude API as a separate optional integration if ever needed. | FUTURE |

---

## 10. Non-Functional Requirements (NFR)

| ID | Requirement | Priority |
|----|-------------|----------|
| NFR-001 | Desktop-first responsive UI; premium enterprise command-center aesthetic. | MUST |
| NFR-002 | Dark navy/black foundation; electric blue accent; mint for positive status; defined palette tokens. | MUST |
| NFR-003 | High information density without clutter; clean typography. | MUST |
| NFR-004 | Type-safe data validation across API boundaries. | MUST |
| NFR-005 | Modular service architecture; portable data model. | MUST |
| NFR-006 | Reasonable interactive load times for dashboards and lists. | SHOULD |
| NFR-007 | Graceful error handling with empty/loading/error states on every screen. | MUST |
| NFR-008 | Logging for server-side operations. | SHOULD |
| NFR-009 | Data persists reliably across restarts (local DB). | MUST |
| NFR-010 | Accessibility: readable contrast, keyboard navigation for core flows. | SHOULD |

---

## 11. Data Integrity Rules (Cross-Cutting)

| ID | Rule | Priority |
|----|------|----------|
| DR-001 | No invented project/initiative/stakeholder/decision/architecture data; placeholders only. | MUST |
| DR-002 | Every AI Product Line initiative belongs to the AI Product Line project. | MUST |
| DR-003 | Every extracted or externally sourced update retains its source reference. | MUST |
| DR-004 | Core relational entities are not replaced by a single unstructured JSON blob. | MUST |
| DR-005 | Demo/sample data is clearly labeled and never presented as real progress. | MUST |
