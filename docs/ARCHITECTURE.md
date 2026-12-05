# Architecture (As-Built — Scaffold)

**Project:** IT Business Partner Workspace
**Version:** 0.1.0 (Phase 1 scaffold)
**Date:** 2026-12-05

This documents what is actually built in the scaffold. The target/full design is in `SOLUTION_ARCHITECTURE.md`; this file tracks the implemented reality.

---

## 1. Runtime
- **Next.js 14.2 (App Router)** single application (UI + server). React 18.3, TypeScript 5 (strict).
- **Tailwind CSS 3.4** with palette tokens in `app/globals.css` + `tailwind.config.ts`.
- **Prisma 5 + SQLite** (`DATABASE_URL=file:...`), client singleton in `lib/db.ts`.
- **Zod** available for validation (used from Phase 2 onward).
- **Vitest** for tests.

## 2. Implemented Structure
```
app/
  layout.tsx            Root layout → AppShell (sidebar + topbar)
  page.tsx              Executive Portfolio Dashboard (scaffold: structure + states)
  error.tsx             Error boundary (no data change on error)
  loading.tsx           Skeleton loading state
  not-found.tsx         404
  {portfolio,projects,tasks,milestones,inbox,documents,raid,
   decisions,architecture,approvals,reports,audit,settings}/page.tsx
                        Honest module placeholders (phase-labeled)
components/
  app-shell.tsx         Shell layout
  sidebar.tsx           Left nav (NAV_ITEMS + PROJECTS), active state, phase badges
  topbar.tsx            Search, approvals badge, notifications, user
  module-placeholder.tsx  "Planned · Phase N" placeholder (no faked functionality)
  ui/{button,card,badge}.tsx  Primitives (cva-based)
lib/
  utils.ts              cn() class merge
  logger.ts             structured server logger (LOG_LEVEL)
  nav.ts                navigation tree + 4 projects
  db.ts                 Prisma client singleton
prisma/
  schema.prisma         datasource + generator + AppMeta (connectivity check)
tests/
  smoke.test.ts         nav/projects invariants
```

## 3. Theme Tokens (implemented)
CSS variables in `app/globals.css`, mapped in `tailwind.config.ts`:
`--background` #0B0F17 · `--surface` #131B2A · `--accent` #5685FF · `--positive` #37D6B0 · `--foreground` #F1F5FC · `--border` rgba(241,245,252,.08). Plus `amber` #F5B544, `danger` #F2566B.

## 4. Error Handling & Logging
- Route-level `error.tsx` + `not-found.tsx`; states reassure "no data changed".
- `lib/logger.ts`: JSON structured logs gated by `LOG_LEVEL`.

## 5. Navigation / Routes
All 14 top-level nav routes exist (no broken links). Non-Phase-1 modules render an honest placeholder stating the arrival phase. Project sub-routes and the 38 architecture maps are added in later phases.

## 6. Data Layer (scaffold)
- Only `AppMeta` exists — a connectivity/migration check. The full 23-entity domain model (`DATA_MODEL.md`) is added in Phase 1 implementation (Step 8), including the 4 projects and 33 AIPL initiatives.

## 7. Not Yet Implemented (by design)
Auth, RBAC enforcement, approval/audit services, PDF/WhatsApp pipelines, architecture map engine, reporting, Excel/MS365 — all scheduled per `IMPLEMENTATION_ROADMAP.md`.

## 8. Known Deviations from Target
- None intentional. Scaffold is a strict subset of `SOLUTION_ARCHITECTURE.md`. Any deviation is logged in `CLAUDE.md` → Riwayat Perubahan via Change Control.
