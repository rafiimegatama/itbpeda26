# Change Control

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

Governs how scope, technology, data model, and approved artifacts change after they are approved.

---

## 1. Principles
1. Approved artifacts (charter, requirements, data model, approved project data) are a **baseline**. Changing a baseline requires an explicit change request and the user's approval.
2. **No silent changes.** Every technology or scope change is documented with reason + impact before adoption.
3. **No destruction of approved data** without explicit approval and an audit trail.
4. Documentation and `CLAUDE.md` are updated as part of any accepted change.

---

## 2. What Requires Change Control
| Change Type | Requires |
|-------------|----------|
| Technology choice (framework, library, DB) | Reason + impact note + user approval |
| Data model / schema change after approval | Impact on existing data + migration + approval |
| Requirement scope add/remove/repriority | Update `REQUIREMENTS.md` + traceability + approval |
| Approval policy change | HIGH-risk approval (see `APPROVAL_POLICY.md`) |
| Deleting/overwriting approved project data | HIGH-risk approval + audit |
| Integration credential/permission change | HIGH-risk approval |

Cosmetic/internal refactors that do not change behavior, schema, scope, or approved data do **not** require a change request (but still follow DoD).

---

## 3. Change Request Flow
```
propose change → record reason + impact (scope/data/risk) 
  → user decision (approve / reject / defer)
  → if approved: implement → update docs + CLAUDE.md Riwayat Perubahan + CHANGELOG
  → if touches approved data: route through approval + audit
```

## 4. Change Request Log
| ID | Date | Type | Description | Reason | Impact | Decision | Status |
|----|------|------|-------------|--------|--------|----------|--------|
| CR-000 | 2026-12-05 | Baseline | Initial docs (Steps 1–6) established as baseline | Project kickoff | Establishes governed baseline | Pending user approval | OPEN |
| CR-001 | 2026-12-05 | Tech + Data model + Process | Architecture Workspace (EDA Map), Phase 4 | Integrate "Peta Enterprise Data Analytics" prototype as native feature | See detail below | **Approved** (user, 2026-12-05) | APPROVED |

### CR-001 detail — Architecture Workspace (EDA Map)
- **New dependency:** `@xyflow/react@12` (React Flow; compatible with React 18; loaded client-only). *Impact:* +client bundle on `/architecture` only.
- **Dependency move:** `pdf-lib` dev → dependencies (done Stage 5, runtime PDF export). **Added** `html-to-image` (map → PNG, client-only) in Stage 5.
- **Data model (additive, nullable/defaulted → safe for existing rows; portable to PostgreSQL):**
  - `ArchitectureNode` += `parentId` (self-relation), `status`, `criticality`, `ownerStakeholderId` (→Stakeholder), `targetDate`, `baselineDate`, `isPinned`; `category` default `OTHER`.
  - `ArchitectureRelationship` += `@@unique([sourceNodeId,targetNodeId,type])` (prevent duplicate links; self-link prevented in domain/service).
  - `RaidItem` += `archNodeId` (→ArchitectureNode), `mitigation`.
  - New model `ProjectBudget` (one per project, `plannedAmount`/`actualAmount`, unit `IDR_JUTA`, `dataConfidence`).
- **Process:** adopt `prisma migrate dev` (versioned SQL migrations) in place of `prisma db push`. Baseline migration `init_eda_architecture` captures the full current schema; dev `dev.db` was recreated + reseeded (33 AIPL intact).
- **Approval policy clarification:** moving a node's position (`positionX/Y`, `isPinned`) is **not** a data change → no audit. All MEDIUM/HIGH changes write `recordAudit`; snapshot stores `projectCode` + `reason` so history survives node deletion.
- **Whole-app light mode (Stage 6, user-approved):** palette tokens became CSS-variable driven; dark stays the default, light via `:root[data-theme="light"]` + top-bar toggle (localStorage). App-wide visual change beyond the EDA Map, as agreed. React Flow map canvas remains dark-styled.
- **Divergences from prototype (prompt overrides):** PDF tables rendered as selectable text via `pdf-lib` (not canvas images); map exported as PNG (may be embedded as an image in a map-only PDF). JSON backup/restore NOT ported (bypasses governance). `localStorage`/`window.claude.*` replaced by Prisma + server actions + normal browser downloads.
- **Decisions (user):** Branch Performance tab = project **MM** (Mandiri Melesat); change PIC/target/criticality = confirm + mandatory reason, applied directly + audited (no Approval Queue; `approval.ts` unchanged); UI English; budget stored in this app; light mode = whole-app (Stage 6).
- **Nav:** `/architecture` placeholder → "Enterprise Data Map".

*(New change requests appended here. One decision maker: the user.)*

---

## 5. Versioning Rules
- Documentation versions tracked per-file header + this log.
- Application version tracked in `CLAUDE.md` and `docs/CHANGELOG.md`.
- Minor bump per completed phase; patch bump per fix; any baseline change noted in Riwayat Perubahan.

## 6. Relationship to Other Governance
- Runtime data changes → `APPROVAL_POLICY.md` (LOW/MEDIUM/HIGH) + `AuditLog`.
- Access decisions → `SECURITY_AND_ACCESS_CONTROL.md`.
- This document governs **artifact/scope/technology** changes; the approval policy governs **data** changes. Both require honesty: nothing reported as done until actually done.
