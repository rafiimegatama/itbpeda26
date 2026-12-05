# Implementation Roadmap

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

Implementation is split into 6 phases. Each phase is gated: it starts only after the previous phase is approved (per the execution protocol). No implementation begins until the architecture (Step 4) and this plan (Step 6) are approved.

**Status legend:** `NOT_STARTED` · `IN_PROGRESS` · `BLOCKED` · `DONE` · `APPROVED`.

---

## Phase Overview

| Phase | Theme | Maps to Protocol Step |
|-------|-------|-----------------------|
| 1 | Foundation | Step 7 (scaffold) + Step 8 |
| 2 | Project Management | Step 9 |
| 3 | Document & Progress Intelligence | Step 10 |
| 4 | Architecture Intelligence | Step 11 |
| 5 | Management Reporting | Step 12 |
| 6 | Integration & Hardening | Step 13 |

---

## PHASE 1 — Foundation

| Phase | Deliverable | Dependencies | Acceptance Criteria | Risks | Status |
|-------|-------------|--------------|---------------------|-------|--------|
| 1 | App scaffold (Next.js + TS + Tailwind + shadcn) | Step 4/6 approval; Node toolchain | App builds and runs; home route renders | Node/toolchain unavailable | NOT_STARTED |
| 1 | Navigation shell (sidebar + top bar) | Scaffold | All nav routes reachable; no broken routes | — | NOT_STARTED |
| 1 | Design system tokens | Scaffold | Palette tokens applied; dark theme | — | NOT_STARTED |
| 1 | Database + Prisma + migrations | Scaffold | DB migrates; Prisma client generated | Schema drift | NOT_STARTED |
| 1 | Seed: 4 projects + 33 AIPL initiatives (placeholder) | DB | Exactly 33 AIPL-001..033, unique, linked to AIPL | Wrong count/duplicates | NOT_STARTED |
| 1 | Portfolio dashboard (read) | Seed, design system | KPIs render from DB per KPI table | Metric mismatch | NOT_STARTED |
| 1 | Project portfolio list + overview | Seed | Lists persist and open | — | NOT_STARTED |

**Exit gate:** dashboard loads, navigation works, records persist, exactly 33 AIPL initiatives, unique IDs, no critical errors.

---

## PHASE 2 — Project Management

| Phase | Deliverable | Dependencies | Acceptance Criteria | Risks | Status |
|-------|-------------|--------------|---------------------|-------|--------|
| 2 | Project detail workspace (tabs) | Phase 1 | Tabs render scoped data | — | NOT_STARTED |
| 2 | Task tracker (CRUD) | Phase 1 | CRUD works; governance on status | Governance bypass | NOT_STARTED |
| 2 | Milestone management + timeline | Phase 1 | CRUD; date change gated | — | NOT_STARTED |
| 2 | RAID register | Phase 1 | 4 RAID types CRUD | — | NOT_STARTED |
| 2 | Decision log + action items | Phase 1 | CRUD; approved-decision edit gated | — | NOT_STARTED |
| 2 | Stakeholders + assignments | Phase 1 | CRUD; PIC change = HIGH | — | NOT_STARTED |
| 2 | Dependencies + health indicators | Tasks/Milestones | Dependencies modeled; health shown | — | NOT_STARTED |
| 2 | Audit on all mutations | Approval/audit services | Every MEDIUM/HIGH change audited | Missing audit hooks | NOT_STARTED |

**Exit gate:** all CRUD follow permission + audit policy; delete of approved/referenced requires confirmation; each module verified independently.

---

## PHASE 3 — Document & Progress Intelligence

| Phase | Deliverable | Dependencies | Acceptance Criteria | Risks | Status |
|-------|-------------|--------------|---------------------|-------|--------|
| 3 | PDF upload + validation | Phase 2 | Valid accepted; invalid rejected | — | NOT_STARTED |
| 3 | PDF text/table extraction + page refs | Upload | Items carry documentId (+page when available) | Scanned PDFs (OCR) | NOT_STARTED |
| 3 | Extraction diff vs records | Extraction | Diff shown; ambiguous flagged | Bad parsing | NOT_STARTED |
| 3 | WhatsApp paste + parse | Phase 2 | Structured items + confidence | Noisy text | NOT_STARTED |
| 3 | Proposed-change pipeline | Approval service | Proposals never auto-apply to baseline | Governance bypass | NOT_STARTED |
| 3 | Approval workflow (queue) | Proposals | Approve/reject/edit → apply + audit | — | NOT_STARTED |
| 3 | Audit trail view | Audit service | Before/after/actor/time/source shown | — | NOT_STARTED |

**Exit gate:** PDF + WhatsApp produce reviewable proposals with source; approved baselines untouched without approval; tested with sample doc + text.

---

## PHASE 4 — Architecture Intelligence

| Phase | Deliverable | Dependencies | Acceptance Criteria | Risks | Status |
|-------|-------------|--------------|---------------------|-------|--------|
| 4 | `ArchitectureMapEngine` (single reusable) | Phase 1 | One engine renders all scopes | 38-component sprawl | NOT_STARTED |
| 4 | Node/relationship CRUD + confidence tags | Engine | CRUD gated; confirmed/assumption/placeholder tags | — | NOT_STARTED |
| 4 | 4 project maps | Engine | Each project map persists/reloads | — | NOT_STARTED |
| 4 | 33 initiative maps | Engine | One map per AIPL-001..033 | — | NOT_STARTED |
| 4 | 1 consolidated AIPL landscape | Engine, initiative maps | Consolidated aggregates/overlays | Performance | NOT_STARTED |
| 4 | Save/load + export | Engine | Reloads from DB; export works | — | NOT_STARTED |

**Exit gate:** node/relationship create+edit, save/load, consolidated landscape, all 33 initiative maps work; no invented systems/vendors.

---

## PHASE 5 — Management Reporting

| Phase | Deliverable | Dependencies | Acceptance Criteria | Risks | Status |
|-------|-------------|--------------|---------------------|-------|--------|
| 5 | PPTX generation (PptxGenJS) | Phases 1–4 data | Native editable text/shapes/tables/charts | Flattened images | NOT_STARTED |
| 5 | Reusable templates (9 report types) | PPTX engine | All 9 types generate | — | NOT_STARTED |
| 5 | Preview + edit before export | Templates | Preview parity; editable | — | NOT_STARTED |
| 5 | PDF preview/export | Templates | PDF matches preview | Render parity | NOT_STARTED |
| 5 | Reporting center UI | Templates | Build/preview/export/publish flow | — | NOT_STARTED |
| 5 | Publish = HIGH approval | Approval service | Publish gated + audited | — | NOT_STARTED |

**Exit gate:** generated PPTX opens with editable native objects; PDF exports; unapproved data never silently included; publish gated.

---

## PHASE 6 — Integration & Hardening

| Phase | Deliverable | Dependencies | Acceptance Criteria | Risks | Status |
|-------|-------------|--------------|---------------------|-------|--------|
| 6 | Excel import/export templates | Phase 2 data | Import diff→approval; export + metadata | — | NOT_STARTED |
| 6 | SharePoint/Graph readiness | Integration service | Status NOT_CONNECTED until real creds; no fake sync | Faked sync | NOT_STARTED |
| 6 | Authentication (Auth.js) | Phase 1 | Login required; session+role | — | NOT_STARTED |
| 6 | RBAC enforcement (server-side) | Auth | Permission matrix enforced | UI-only checks | NOT_STARTED |
| 6 | Backup & recovery | DB | Backup/restore documented + tested | — | NOT_STARTED |
| 6 | Deployment docs | All | Deploy guide reproducible | — | NOT_STARTED |
| 6 | Security + performance hardening | All | No critical findings; acceptable load | — | NOT_STARTED |

**Exit gate:** Excel import/export works; integration never faked; auth + RBAC enforced; backup/deploy documented. (n8n = optional future extension.)

---

## Cross-Phase Testing Strategy
- **Unit:** services + Zod schemas (Vitest/Jest).
- **Integration:** API route handlers against a test DB.
- **E2E (key flows):** seed→dashboard, task CRUD + governance, PDF/WhatsApp propose→approve→audit, map save/load, report generate→export (Playwright).
- **Governance tests (mandatory):** approved baseline cannot change without approval; LOW never commits to approved data; HIGH requires explicit confirm; audit written on every applied change.
- **Data-integrity tests:** exactly 33 AIPL initiatives, unique IDs, all linked to AIPL.

## Versioning & Change Log
- Semantic-ish app version in `CLAUDE.md` + `docs/CHANGELOG.md` (created in Phase 1/Step 8).
- Each phase completion bumps minor version; fixes bump patch.
- Technology changes require a Change Control entry (reason + impact) before adoption.

## Git Strategy (if repo initialized)
- Trunk-based with short-lived feature branches per deliverable; no direct commits to main without the user's request.
- Conventional-commit style messages. Phase tags (e.g. `phase-1-done`).
- Commits/pushes only when the user asks.
