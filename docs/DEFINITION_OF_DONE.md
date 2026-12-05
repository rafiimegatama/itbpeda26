# Definition of Done (DoD)

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

A deliverable is "Done" only when ALL applicable criteria below are satisfied. "Works on my screen" is not Done.

---

## 1. Functional
- [ ] Implements the approved requirement(s); requirement ID(s) referenced.
- [ ] All stated user actions work end to end against the real database (not mocked UI).
- [ ] CRUD operations persist and survive an app restart.
- [ ] No broken routes/links introduced.

## 2. Data & Governance
- [ ] Mutations route through the approval/governance layer per `APPROVAL_POLICY.md`.
- [ ] LOW operations produce proposals/drafts only — never commit to approved data.
- [ ] MEDIUM operations require review (unless policy explicitly enables auto-apply).
- [ ] HIGH operations require explicit confirmation and cannot auto-apply.
- [ ] Every applied MEDIUM/HIGH change writes an audit entry (actor, action, before, after, source, timestamp).
- [ ] Externally sourced data retains its source reference (document+page when available / WhatsApp rawText / Excel file).
- [ ] No fabricated data; placeholders used and clearly labeled where data is unavailable.

## 3. UI/UX
- [ ] Matches `UI_UX_SPECIFICATION.md` (layout, palette tokens, components).
- [ ] Empty, Loading, and Error states implemented.
- [ ] Governance cues present (Proposed badge, baseline lock, "Not connected", placeholder labels).
- [ ] Responsive at ≥1280 / ≤1024 / ≤768; page body never scrolls horizontally.
- [ ] Reuses shared components (e.g. `TaskTable`, `ArchitectureMapEngine`) — no duplicated implementations.

## 4. Code Quality
- [ ] TypeScript: no `any` in public interfaces; no new type errors.
- [ ] Zod validation at every API boundary.
- [ ] Services return DTOs; raw Prisma models/secrets never sent to the client.
- [ ] Lint passes; code matches existing conventions.
- [ ] No secrets committed; env vars documented in `.env.example`.

## 5. Testing
- [ ] Unit tests for new service logic and Zod schemas.
- [ ] Governance tests for any new mutating path (baseline protection, risk gating, audit written).
- [ ] Key user flow covered by an integration/E2E test where applicable.
- [ ] Data-integrity invariants still hold (exactly 33 AIPL initiatives, unique IDs, AIPL linkage).
- [ ] All tests pass; failures are reported honestly, not hidden.

## 6. Verification & Honesty
- [ ] Feature exercised in the running app (observed behavior, not just green tests).
- [ ] Build succeeds; runtime has no critical console/server errors.
- [ ] No integration claimed "connected" unless actually tested with valid credentials.
- [ ] Nothing reported as "completed" while it is only proposed/pending.

## 7. Documentation
- [ ] `docs/IMPLEMENTATION_STATUS.md` updated.
- [ ] `docs/CHANGELOG.md` updated.
- [ ] `CLAUDE.md` current phase/version/known-limitations updated.
- [ ] Known limitations recorded honestly.

## 8. Phase Exit (in addition to per-deliverable DoD)
- [ ] Phase exit gate (from `IMPLEMENTATION_ROADMAP.md`) met and demonstrated.
- [ ] User approval obtained before starting the next phase.
