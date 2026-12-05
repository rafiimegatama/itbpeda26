# Requirement Traceability Matrix

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

Maps each requirement (from `REQUIREMENTS.md`) to module, priority, acceptance criteria, data source, and whether human approval is required.

**Data Source values:** User-entered · PDF extraction · WhatsApp paste · Excel import · System-generated · Placeholder · Config.
**Approval Required values:** None (LOW) · Review (MEDIUM) · Explicit (HIGH).

---

## Projects Coverage Check

| Project | Code | Represented By |
|---------|------|----------------|
| Master Data Management | MDM | FR-PPM-001, all PPM/DOC/WA/ARC/RPT requirements apply |
| New Data Lakehouse | NDL | FR-PPM-001, all PPM/DOC/WA/ARC/RPT requirements apply |
| AI Product Line | AIPL | FR-PPM-001, FR-PPM-002, FR-PPM-015, FR-ARC-003, FR-ARC-004, FR-RPT-004 (33 initiatives AIPL-001..033) |
| Mandiri Melesat | MM | FR-PPM-001, all PPM/DOC/WA/ARC/RPT requirements apply |

---

## 1. Project Portfolio Management

| Requirement ID | Module | Requirement | Priority | Acceptance Criteria | Data Source | Approval Required |
|---|---|---|---|---|---|---|
| FR-PPM-001 | PPM | Four primary projects exist | MUST | MDM, NDL, AIPL, MM persist and are retrievable | User-entered / Placeholder | None |
| FR-PPM-002 | PPM | Exactly 33 AIPL initiatives | MUST | 33 records, IDs AIPL-001..033, unique, all linked to AIPL | Placeholder | None |
| FR-PPM-003 | PPM | Portfolio dashboard | MUST | Shows counts, health, progress, milestones, risks, approvals, recent updates | System-generated | None |
| FR-PPM-004 | PPM | Project overview | MUST | Per-project overview renders with live data | User-entered | None |
| FR-PPM-005 | PPM | Progress tracking | MUST | Progress value editable; change audited | User-entered / PDF / WhatsApp | Review |
| FR-PPM-006 | PPM | Milestone tracking | MUST | Milestones with date + status; date change audited | User-entered / PDF | Review |
| FR-PPM-007 | PPM | Task management (CRUD) | MUST | Create/read/update/delete tasks with owner, status, due date | User-entered / PDF / WhatsApp | Review (status) |
| FR-PPM-008 | PPM | Dependencies | SHOULD | Task/project dependencies modeled and displayed | User-entered | Review |
| FR-PPM-009 | PPM | Timeline / Gantt | SHOULD | Timeline view renders milestones/tasks | System-generated | None |
| FR-PPM-010 | PPM | Project health | MUST | Health status set and shown; change audited | User-entered | Review |
| FR-PPM-011 | PPM | RAID register | MUST | Risks/Issues/Assumptions/Dependencies CRUD | User-entered / PDF / WhatsApp | Review |
| FR-PPM-012 | PPM | Decision log | MUST | Decisions recorded with date, owner, status | User-entered / PDF | Review |
| FR-PPM-013 | PPM | Action items | MUST | Action items CRUD with owner and due date | User-entered / WhatsApp | Review |
| FR-PPM-014 | PPM | Stakeholders & assignments | MUST | Stakeholders CRUD; assignment to projects | User-entered | Review (PIC change = Explicit) |
| FR-PPM-015 | PPM | AIPL initiative detail | MUST | Each AIPL-0xx has a detail view | Placeholder | None |

---

## 2. Document Intelligence

| Requirement ID | Module | Requirement | Priority | Acceptance Criteria | Data Source | Approval Required |
|---|---|---|---|---|---|---|
| FR-DOC-001 | DOC | Upload + validate PDF | MUST | Valid PDF accepted; invalid rejected with message | PDF extraction | None |
| FR-DOC-002 | DOC | Extract text/tables | MUST | Text and tables extracted from PDF | PDF extraction | None |
| FR-DOC-003 | DOC | Identify project + period | MUST | Target project and reporting period inferred/confirmed | PDF extraction | None |
| FR-DOC-004 | DOC | Extract structured items | MUST | Milestones/tasks/status/progress/risks/issues/dates/decisions/actions extracted | PDF extraction | None |
| FR-DOC-005 | DOC | Source + page reference | MUST | Each item shows source doc + page | PDF extraction | None |
| FR-DOC-006 | DOC | Compare vs records | MUST | Diff between extracted and existing shown | System-generated | None |
| FR-DOC-007 | DOC | Propose, not overwrite | MUST | Changes queued as proposals; approved data untouched until approval | System-generated | Review |
| FR-DOC-008 | DOC | Human review for ambiguity | MUST | Ambiguous/conflicting items flagged for review | System-generated | Review |
| FR-DOC-009 | DOC | Approve/reject/edit | MUST | User can approve, reject, or edit each proposed change | User-entered | Review |
| FR-DOC-010 | DOC | Apply + audit | MUST | Approved changes applied; audit entry written | System-generated | Review |

---

## 3. WhatsApp Progress Inbox

| Requirement ID | Module | Requirement | Priority | Acceptance Criteria | Data Source | Approval Required |
|---|---|---|---|---|---|---|
| FR-WA-001 | WA | Text-paste interface | MUST | User can paste conversation text | WhatsApp paste | None |
| FR-WA-002 | WA | Parse messages | MUST | Messages parsed into structured records | WhatsApp paste | None |
| FR-WA-003 | WA | Extract fields | MUST | Project/initiative/task/PIC/date/status/blockers/risks/actions extracted | WhatsApp paste | None |
| FR-WA-004 | WA | Confidence + missing info | MUST | Uncertain/missing fields flagged with confidence | System-generated | None |
| FR-WA-005 | WA | Compare vs records | MUST | Diff vs current records shown | System-generated | None |
| FR-WA-006 | WA | Submit for approval | MUST | Proposed changes enter approval queue | System-generated | Review |
| FR-WA-007 | WA | Apply + audit source | MUST | Approved changes applied; source text + audit stored | System-generated | Review |
| FR-WA-008 | WA | No WhatsApp API | MUST | No live API dependency in initial version | — | None |

---

## 4. Architecture & Surrounding Landscape

| Requirement ID | Module | Requirement | Priority | Acceptance Criteria | Data Source | Approval Required |
|---|---|---|---|---|---|---|
| FR-ARC-001 | ARC | Interactive map | MUST | Nodes/relationships/grouping/zoom/pan/detail panel work | User-entered | None (view) |
| FR-ARC-002 | ARC | Project-level maps | MUST | A map exists for each of the 4 projects | User-entered / Placeholder | Review (edit) |
| FR-ARC-003 | ARC | 33 initiative maps | MUST | One map per AIPL-001..033 | Placeholder | Review (edit) |
| FR-ARC-004 | ARC | Consolidated AIPL landscape | MUST | One consolidated AIPL landscape exists | Placeholder | Review (edit) |
| FR-ARC-005 | ARC | Represent landscape elements | MUST | Systems/apps/DBs/APIs/integrations/data flows/infra/vendors/deps modeled | User-entered | Review |
| FR-ARC-006 | ARC | Node/relationship CRUD | MUST | Add/edit/delete subject to approval policy | User-entered | Review |
| FR-ARC-007 | ARC | Confirmed vs assumption | MUST | Each element tagged confirmed/assumption/placeholder | User-entered | None |
| FR-ARC-008 | ARC | Save/reload state | MUST | Map persists and reloads from DB | System-generated | None |
| FR-ARC-009 | ARC | Export | SHOULD | Architecture exportable where feasible | System-generated | None |
| FR-ARC-010 | ARC | No invented details | MUST | No fabricated systems/vendors/interfaces | — | None |

---

## 5. Management Reporting

| Requirement ID | Module | Requirement | Priority | Acceptance Criteria | Data Source | Approval Required |
|---|---|---|---|---|---|---|
| FR-RPT-001 | RPT | Editable PPTX | MUST | PPTX opens with native editable text/shapes/tables/charts | System-generated | None (generate) |
| FR-RPT-002 | RPT | Not screenshots | MUST | No flattened-image slides | System-generated | None |
| FR-RPT-003 | RPT | Reusable templates | MUST | Consistent corporate template applied | Config | None |
| FR-RPT-004 | RPT | All report types | MUST | 9 report types generatable (incl. AIPL consolidated + initiative) | System-generated | None |
| FR-RPT-005 | RPT | Date/period + source labels | SHOULD | Reports show period and data-source references | System-generated | None |
| FR-RPT-006 | RPT | Preview + edit before export | MUST | Preview shown; content editable pre-export | User-entered | None |
| FR-RPT-007 | RPT | PDF preview/export | MUST | PDF generated and downloadable | System-generated | None |
| FR-RPT-008 | RPT | No unapproved data | MUST | Reports exclude unapproved data unless explicitly included and labeled | System-generated | None |
| FR-RPT-009 | RPT | Publish = HIGH risk | MUST | Publishing/distribution requires explicit approval | User-entered | Explicit |

---

## 6. Centralized Workspace

| Requirement ID | Module | Requirement | Priority | Acceptance Criteria | Data Source | Approval Required |
|---|---|---|---|---|---|---|
| FR-WS-001 | WS | Dashboard | MUST | Overview route renders | System-generated | None |
| FR-WS-002 | WS | Project workspace | MUST | Project workspace route renders | User-entered | None |
| FR-WS-003 | WS | Task tracker | MUST | Task tracker route renders | User-entered | None |
| FR-WS-004 | WS | Document repository | MUST | Repository lists uploaded docs | PDF extraction | None |
| FR-WS-005 | WS | Progress inbox | MUST | Inbox route renders | WhatsApp paste | None |
| FR-WS-006 | WS | Approval queue | MUST | Pending approvals listed and actionable | System-generated | Review/Explicit |
| FR-WS-007 | WS | Decision log | MUST | Decision log route renders | User-entered | None |
| FR-WS-008 | WS | RAID register | MUST | RAID route renders | User-entered | None |
| FR-WS-009 | WS | Milestone tracker | MUST | Milestone route renders | User-entered | None |
| FR-WS-010 | WS | Architecture workspace | MUST | Architecture route renders | User-entered | None |
| FR-WS-011 | WS | Reporting center | MUST | Reporting route renders | System-generated | None |
| FR-WS-012 | WS | Audit history | MUST | Audit log viewable | System-generated | None |
| FR-WS-013 | WS | Settings & integrations | MUST | Settings route renders | Config | Explicit (credential change) |
| FR-WS-014 | WS | Persistent navigation | MUST | Sidebar + top nav on all routes | System-generated | None |

---

## 7. Governance, Security, Integration, Non-Functional

| Requirement ID | Module | Requirement | Priority | Acceptance Criteria | Data Source | Approval Required |
|---|---|---|---|---|---|---|
| FR-GOV-001 | GOV | Risk classification | MUST | Operations tagged LOW/MEDIUM/HIGH | Config | None |
| FR-GOV-002 | GOV | LOW = proposals only | MUST | Low-risk output never auto-commits to approved data | System-generated | None |
| FR-GOV-003 | GOV | MEDIUM = review | MUST | Medium-risk routed to approval per policy | System-generated | Review |
| FR-GOV-004 | GOV | HIGH = explicit approval | MUST | High-risk blocked until explicit approval | System-generated | Explicit |
| FR-GOV-005 | GOV | Honest status | MUST | Proposed actions never reported as completed | System-generated | None |
| FR-GOV-006 | GOV | Audit entries | MUST | Who/what/when/before/after/source recorded | System-generated | None |
| FR-GOV-007 | GOV | Configurable policy | SHOULD | Approval requirements configurable | Config | Explicit |
| FR-GOV-008 | GOV | Protect approved data | MUST | No delete/change of approved data without approval | System-generated | Explicit |
| FR-SEC-001 | SEC | RBAC | MUST | Roles gate access to actions | Config | Explicit |
| FR-SEC-002 | SEC | No creds in source | MUST | Secrets only via env vars | Config | — |
| FR-SEC-003 | SEC | Authentication | SHOULD | App requires login | Config | — |
| FR-SEC-004 | SEC | Permission checks | MUST | Medium/high ops permission-checked | Config | Review/Explicit |
| FR-SEC-005 | SEC | Append-only audit | SHOULD | Audit log tamper-evident | System-generated | — |
| FR-SEC-006 | SEC | Integration creds safe | MUST | Credentials never client-exposed | Config | Explicit |
| FR-INT-001 | INT | Excel import | MUST | Master data importable from Excel | Excel import | Review |
| FR-INT-002 | INT | Excel export | MUST | Master data exportable to Excel | System-generated | None |
| FR-INT-003 | INT | Import/export metadata | SHOULD | Last time, file name, version shown | System-generated | None |
| FR-INT-004 | INT | MS Graph/SharePoint readiness | FUTURE | Design present; no live sync without creds | Config | Explicit |
| FR-INT-005 | INT | No simulated sync | MUST | Sync never faked as successful | — | — |
| FR-INT-006 | INT | n8n optional | FUTURE | Not a mandatory dependency | Config | — |
| FR-INT-007 | INT | Claude API optional | FUTURE | Separate optional integration | Config | Explicit |
| NFR-001 | NFR | Desktop-first responsive premium UI | MUST | Command-center aesthetic on desktop | — | — |
| NFR-002 | NFR | Palette tokens | MUST | Defined dark/electric-blue/mint tokens applied | Config | — |
| NFR-003 | NFR | Dense, clean | MUST | High density, no clutter | — | — |
| NFR-004 | NFR | Type-safe validation | MUST | API inputs validated | — | — |
| NFR-005 | NFR | Modular + portable | MUST | Modular services; portable data model | — | — |
| NFR-006 | NFR | Load times | SHOULD | Dashboards/lists load acceptably | — | — |
| NFR-007 | NFR | State handling | MUST | Empty/loading/error states everywhere | — | — |
| NFR-008 | NFR | Logging | SHOULD | Server ops logged | System-generated | — |
| NFR-009 | NFR | Persistence | MUST | Data survives restart | System-generated | — |
| NFR-010 | NFR | Accessibility | SHOULD | Contrast + keyboard nav for core flows | — | — |

---

## Data Integrity Rules

| Requirement ID | Rule | Priority | Acceptance Criteria | Approval Required |
|---|---|---|---|---|
| DR-001 | No invented data | MUST | Placeholders where data unavailable | — |
| DR-002 | AIPL initiatives belong to AIPL | MUST | All 33 linked to AIPL project | — |
| DR-003 | Retain source reference | MUST | Every external update keeps source | — |
| DR-004 | No JSON-blob core entities | MUST | Core entities relational | — |
| DR-005 | Demo data labeled | MUST | Sample data clearly marked | — |

---

## Notes

- Approval values reflect the **default** policy; FR-GOV-007 allows the policy to be configured.
- "Review (MEDIUM)" items may be auto-applied only if policy is explicitly configured to allow it; the default is to require review.
- AIPL initiative names/descriptions remain placeholders until the user supplies real data (DR-001).
