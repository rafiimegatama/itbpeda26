# Security & Access Control

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

---

## 1. Principles

1. **Least privilege** — each role gets only the permissions its workflows require.
2. **Enforce in the service layer** — permission checks run server-side, not only in the UI.
3. **Approval ≠ permission** — having permission to request a change does not bypass the approval step for MEDIUM/HIGH actions.
4. **No secrets in source** — credentials live only in environment variables (FR-SEC-002/006).
5. **Append-only audit** — sensitive changes are recorded immutably (FR-SEC-005).
6. **Honest state** — the system never reports a proposed action as completed (FR-GOV-005).

---

## 2. Roles

| Role | Description |
|------|-------------|
| `ADMIN` | Full configuration + user/role management + approval policy. |
| `IT_BUSINESS_PARTNER` | Portfolio oversight, reporting, can approve. |
| `PROJECT_MANAGER` | Manage own projects' tasks/milestones/RAID/decisions/stakeholders. |
| `ANALYST` | Intake: PDF upload, WhatsApp paste, propose updates. Cannot approve. |
| `ARCHITECT` | Edit architecture maps (proposes per policy). |
| `APPROVER` | Review and decide Approval Queue items. |
| `VIEWER` | Read-only across dashboards and registers. |

> Roles are a starting model; final mapping confirmed before Phase 6 auth hardening.

---

## 3. Permission Matrix

Legend: `R` read · `C` create/propose · `U` update/propose · `D` delete (request) · `A` approve · `—` none.
(Create/update/delete by non-approvers generate Approval Requests where the action is MEDIUM/HIGH.)

| Capability | ADMIN | IT_BP | PM | ANALYST | ARCHITECT | APPROVER | VIEWER |
|-----------|:-----:|:-----:|:--:|:-------:|:---------:|:--------:|:------:|
| View dashboards/registers | R | R | R | R | R | R | R |
| Projects (create/edit) | CU | U | U* | — | — | — | — |
| Tasks | CUD | CU | CUD* | CU | — | — | R |
| Milestones | CUD | CU | CUD* | CU | — | — | R |
| RAID | CUD | CU | CUD* | CU | — | — | R |
| Decisions | CUD | CU | CU* | C | — | — | R |
| Action items | CUD | CU | CUD* | CU | — | — | R |
| Stakeholders / assignments | CUD | CU | U* | — | — | — | R |
| Change PIC / ownership (HIGH) | request+A | request | request* | — | — | A | — |
| PDF upload / extraction | CU | CU | CU | CU | — | — | R |
| WhatsApp paste / parse | CU | CU | CU | CU | — | — | R |
| Architecture nodes/relationships | CUD | CU | U* | — | CUD | — | R |
| Approval Queue decisions | A | A | — | — | — | A | — |
| Reports: generate/preview/export | CU | CU | CU* | CU | — | — | R |
| Reports: publish/distribute (HIGH) | request+A | request+A | request* | — | — | A | — |
| Excel import (MEDIUM) | request+A | request | request* | request | — | A | — |
| Excel export | CU | CU | CU* | CU | — | — | R |
| Delete approved data (HIGH) | request+A | request | request* | — | — | A | — |
| Settings / approval policy (HIGH) | CU+A | request | — | — | — | A | — |
| Integration credentials (HIGH) | CU+A | — | — | — | — | A | — |
| User / role management | CUD | — | — | — | — | — | — |
| Audit trail | R | R | R | R | R | R | R |

`*` = scoped to the project(s) the PM is assigned to.

---

## 4. Risk Level → Enforcement Mapping

| Risk | Enforcement |
|------|-------------|
| LOW | Permission check only; produces proposal/draft — never commits to approved data. |
| MEDIUM | Permission check + routes to Approval Queue (auto-apply only if policy explicitly allows). |
| HIGH | Permission check + **mandatory** explicit approval by an APPROVER/ADMIN; cannot be auto-applied. |

HIGH-risk actions (always explicit approval): delete project data, overwrite approved records/baselines, change ownership/PIC, change approved baselines, publish/distribute reports, change integration credentials or permissions, change approval policy.

---

## 5. Authentication

- Auth.js (NextAuth) session-based authentication.
- Initial version: credentials provider (local users) with hashed passwords; designed to swap to SSO / Microsoft Entra ID later.
- Session carries `userId` + `role`; server actions/route handlers resolve and check it.
- No anonymous write access.

---

## 6. Secrets & Credential Handling

- All secrets (DB URL, auth secret, future Graph client secret) via environment variables; `.env` git-ignored; `.env.example` documents keys with placeholder values.
- Integration credentials are **never** stored in the database `configPayload` nor in source.
- Integration status is `NOT_CONNECTED` until a real authenticated call succeeds — no simulated connection (FR-INT-005).

---

## 7. Audit & Traceability

- Every MEDIUM/HIGH applied change writes an `AuditLog` row: actor, action, entity, before/after snapshot, source type, source ref, approval reference, timestamp.
- Audit log is append-only; no UI path updates or deletes it.
- Externally sourced changes retain their source (PDF+page, WhatsApp rawText, Excel file) (DR-003).

---

## 8. Data Protection Notes

- Input validation via Zod at every API boundary (prevents malformed/injection payloads).
- File uploads validated by type + size; stored outside the web root; served via controlled handlers.
- Principle: the client never receives raw Prisma models or secrets — only DTOs.

---

## 9. Out of Scope (initial)

- Full SSO/MFA (designed for, not implemented initially).
- Field-level encryption at rest (depends on enterprise DB choice).
- Fine-grained per-record ACLs beyond project scoping (FUTURE).
