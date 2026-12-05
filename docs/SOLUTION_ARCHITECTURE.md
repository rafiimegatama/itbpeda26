# Solution Architecture

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

---

## 1. Architecture Overview

A single Next.js (App Router) application provides both the frontend and the backend (Route Handlers + Server Actions), backed by a Prisma-managed relational database. The design is modular, type-safe end to end, and portable from a local SQLite dev database to an enterprise RDBMS (PostgreSQL) with no model rewrite.

```
┌──────────────────────────────────────────────────────────────┐
│                         Browser (Desktop-first)                │
│  React + TypeScript + Tailwind + shadcn/ui                     │
│  Recharts (charts) · React Flow (architecture maps)            │
└───────────────┬────────────────────────────────────────────────┘
                │ HTTP (typed fetch / Server Actions)
┌───────────────▼────────────────────────────────────────────────┐
│                    Next.js App (App Router)                      │
│  ┌──────────────┐  ┌───────────────┐  ┌──────────────────────┐ │
│  │  UI / Pages  │  │ Route Handlers│  │  Service Layer        │ │
│  │  (RSC + CSR) │  │  /api/*       │  │  (modular services)   │ │
│  └──────────────┘  └───────┬───────┘  └──────────┬───────────┘ │
│                            │ Zod validation       │             │
│  ┌─────────────────────────▼──────────────────────▼──────────┐ │
│  │  Domain Services: project, task, milestone, raid,          │ │
│  │  decision, stakeholder, document(PDF), progress(WhatsApp), │ │
│  │  architecture, approval, audit, report(PPTX/PDF),          │ │
│  │  integration(Excel/Graph-ready)                            │ │
│  └─────────────────────────┬──────────────────────────────────┘ │
│                            │ Prisma Client                        │
└────────────────────────────┼────────────────────────────────────┘
                             │
         ┌───────────────────▼───────────────────┐
         │  Relational DB (SQLite dev → Postgres) │
         │  + local file storage (uploads/)       │
         └────────────────────────────────────────┘
```

---

## 2. Technology Decisions & Rationale

| Layer | Choice | Rationale | Impact if changed |
|-------|--------|-----------|-------------------|
| App framework | **Next.js (App Router) + React + TypeScript** | One codebase for UI + API; RSC for data-dense dashboards; strong typing | Changing to split SPA+API adds deploy/ops overhead |
| Styling | **Tailwind CSS + shadcn/ui** | Fast, consistent, themeable; matches premium command-center aesthetic | Swapping UI kit means re-theming components |
| Charts | **Recharts** | React-native charts; editable data; good for dashboards | Alternative (visx/ECharts) = more code |
| Architecture maps | **React Flow** | Purpose-built interactive node/edge canvas (zoom/pan/group/detail) | Hand-rolling SVG is costly and fragile |
| Timeline/Gantt | **Lightweight Gantt (frappe-gantt or custom React component)** | Milestone/task timeline without heavy enterprise Gantt deps | Heavy Gantt libs add bundle + licensing concerns |
| Validation | **Zod** | Single source of truth for types + runtime validation at API boundary (NFR-004) | Without it, type-safety stops at compile time |
| ORM / DB | **Prisma + SQLite (dev)** | Rapid local start; migrations; portable schema to Postgres | Raw SQL reduces portability + safety |
| PDF text extraction | **pdf-parse / pdfjs-dist (text) + table heuristics** | Server-side text + page refs; no external service | OCR for scanned PDFs is a FUTURE add-on |
| PPTX generation | **PptxGenJS** | Native editable text/shapes/tables/charts (FR-RPT-001/002) | Image-based gen would violate requirement |
| PDF export | **Headless render of report HTML → PDF (e.g. Playwright/Puppeteer) or pdf-lib** | Preview parity + export | Decide concretely in Phase 5 |
| Excel | **SheetJS (xlsx) / exceljs** | Import/export master data (FR-INT-001/002) | — |
| Auth | **NextAuth (Auth.js) credentials/provider, RBAC in app** | Standard, pluggable; env-based secrets | Deferred depth per phase |
| File storage | **Local `uploads/` (dev)**, abstracted behind a storage service | Portable to S3/Azure Blob later | Abstraction prevents lock-in |

> Any change to these choices is documented in `CLAUDE.md` → *Riwayat Perubahan* with reason + impact, per Change Control.

---

## 3. Module / Service Architecture

Each domain is a service module with a typed interface, Zod schemas, and Prisma access. Services never expose Prisma models directly to the client; they return DTOs.

| Service | Responsibility |
|---------|----------------|
| `projectService` | Projects, initiatives (incl. 33 AIPL), progress, health |
| `taskService` | Tasks, dependencies, action items |
| `milestoneService` | Milestones, timeline |
| `raidService` | Risks, issues, assumptions, dependencies |
| `decisionService` | Decision log |
| `stakeholderService` | Stakeholders, assignments |
| `documentService` | PDF upload, extraction pipeline, extracted-info diffs |
| `progressService` | WhatsApp paste parsing pipeline |
| `architectureService` | Nodes, relationships, map scopes, tags |
| `approvalService` | Approval requests, policy evaluation, apply-on-approve |
| `auditService` | Immutable audit log writes/reads |
| `reportService` | PPTX + PDF generation from live data |
| `integrationService` | Excel import/export; Graph/SharePoint readiness (no fake sync) |
| `authService` | Authentication, roles, permission checks |

**Governance is centralized:** mutating services do not commit MEDIUM/HIGH changes directly. They call `approvalService.evaluate(change)` which either applies-and-audits (if policy permits) or creates an `ApprovalRequest`. `auditService` is called on every applied change.

---

## 4. PDF Ingestion Pipeline

```
upload → validate(type,size) → store file (uploads/) → create Document
      → extract text + page map (pdfjs) → table heuristics
      → classify items (milestone/task/status/progress/risk/issue/decision/action)
      → attach sourceDocumentId + pageNumber to each ExtractedInformation
      → diff vs existing records
      → create ApprovalRequest(s) (LOW extract, MEDIUM/HIGH apply)
      → human review → approve/edit/reject → apply → audit
```
No approved baseline is modified before explicit approval. Every extracted item keeps `sourceDocumentId` + `pageNumber` (DR-003).

---

## 5. WhatsApp Text Parsing Pipeline

```
paste text → create ProgressUpdate (rawText retained)
          → segment messages (timestamp/author heuristics)
          → extract fields (project/initiative, task, PIC, date, status, blockers, risks, actions)
          → confidence scoring + missing-field flags
          → diff vs existing records
          → create ApprovalRequest(s)
          → human review → approve/edit/reject → apply → audit (source = rawText)
```
No live WhatsApp API (FR-WA-008). `rawText` retained as source (DR-003).

---

## 6. PowerPoint / PDF Generation Pipeline

```
select report type + scope + period + template
  → reportService gathers APPROVED data (+ optional labeled drafts)
  → build slide model (text, shapes, tables, Recharts-derived chart data)
  → PptxGenJS renders native-editable objects (no images)
  → preview (HTML parity) → user edits → export PPTX
  → optional PDF export (headless render / pdf-lib)
  → publish/distribute = HIGH approval
```

---

## 7. Architecture Visualization

React Flow canvas per scope (project map ×4, initiative map ×33, consolidated AIPL ×1). Nodes/edges persisted in `ArchitectureNode` / `ArchitectureRelationship` with `scopeType` + `scopeId`, `status` (confirmed/assumption/placeholder), category, and position. Load reads by scope; save persists layout + content; edits route through approval.

---

## 8. Excel Import/Export & Future MS 365

- Export: `integrationService.exportExcel(scope)` → `.xlsx` with master data; records `IntegrationConfiguration.lastExportAt` + file name.
- Import: upload `.xlsx` → validate → diff → ApprovalRequest → apply → records `lastImportAt`, file name, version.
- **Microsoft Graph / SharePoint:** interface designed (`integrationService.graph.*`) but returns `status: "not_connected"` unless valid credentials are present and a real call succeeds. **No simulated sync** (FR-INT-005).
- n8n / Claude API: optional future adapters behind the same service boundary; not required for first version.

---

## 9. Authentication & Authorization

- Auth via Auth.js; session carries user + role.
- RBAC enforced in the service layer (not only UI). Permission matrix in `SECURITY_AND_ACCESS_CONTROL.md`.
- HIGH-risk actions require both permission AND explicit approval step.
- Secrets only via environment variables; never in source (FR-SEC-002).

---

## 10. Audit Logging

`auditService.record({ actor, action, entityType, entityId, before, after, source, approvalRequestId })` is invoked on every applied MEDIUM/HIGH change. `AuditLog` is append-only (no update/delete exposed). Before/after stored as structured snapshots (JSON column used **only** for the diff snapshot, not as a replacement for the relational entity — DR-004).

---

## 11. Human Approval Mechanism

- `ApprovalRequest` records the proposed change (`entityType`, `entityId` or `payload` for creates), `riskLevel`, `source`, `requestedBy`, `status`.
- `approvalService` evaluates policy (`APPROVAL_POLICY.md`): auto-apply (if allowed) or queue.
- On approve: apply change + write audit + link `approvalRequestId`. On reject: discard + audit the rejection.
- Status never reported as "done" while `PENDING` (FR-GOV-005).

---

## 12. Environments & Portability

| Concern | Dev | Future Enterprise |
|---------|-----|-------------------|
| DB | SQLite file | PostgreSQL (same Prisma schema) |
| File storage | local `uploads/` | S3 / Azure Blob (storage abstraction) |
| Auth | local credentials | SSO / Entra ID via Auth.js |
| Integrations | Excel manual | + MS Graph/SharePoint (when credentialed) |

Schema avoids SQLite-only features; enum-like fields use string enums validated by Zod + Prisma for cross-DB portability.

---

## 13. Non-Functional Alignment

- **Type safety (NFR-004):** Zod at boundaries + Prisma types + shared TS types.
- **Modularity/portability (NFR-005):** service layer + portable schema.
- **State handling (NFR-007):** every screen defines empty/loading/error states (Step 5).
- **Logging (NFR-008):** structured server logs in services.
- **Persistence (NFR-009):** Prisma + migrations.
