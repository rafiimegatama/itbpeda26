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
