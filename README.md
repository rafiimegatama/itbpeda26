# IT Business Partner Workspace

Enterprise Project Intelligence Platform — a centralized command center for portfolio management, project execution, progress monitoring, decision-making, architecture landscape, and management reporting.

> **Status:** Phase 1 scaffold (v0.1.0). Navigation, layout, theme, database, and tooling configured. Live project records and the 33 AI Product Line initiatives are implemented in Phase 1 (Step 8). No project data is fabricated.

## Tech Stack
- **Next.js 14 (App Router) + React 18 + TypeScript**
- **Tailwind CSS** (palette tokens per `docs/UI_UX_SPECIFICATION.md`)
- **Prisma + SQLite** (dev; portable to PostgreSQL)
- **Zod** for validation · **Vitest** for tests
- Planned: Recharts (charts), React Flow (architecture maps), PptxGenJS (reports)

## Prerequisites
- Node.js 18+ (verified with v24.14.0)
- npm 9+ (verified with 11.9.0)

## Getting Started
```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env        # adjust if needed; defaults to local SQLite

# 3. Set up the database
npm run prisma:generate
npm run prisma:push         # or: npm run prisma:migrate

# 4. Run the dev server
npm run dev                 # http://localhost:3000
```

## Scripts
| Script | Purpose |
|--------|---------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Lint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Run tests (Vitest) |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:push` | Sync schema to the dev DB |

## Project Structure
```
app/            Next.js routes (App Router)
components/     shared UI + app shell (sidebar, topbar)
components/ui/  UI primitives
lib/            utils, logger, nav config, db client
prisma/         schema + migrations
docs/           full project documentation
tests/          unit/smoke tests
```

## Documentation
See `docs/` for charter, requirements, workflows, architecture, data model, ERD, security, approval policy, UI/UX spec, roadmap, DoD, and change control. Project rules live in `CLAUDE.md`.

## Governance (summary)
- Controlled autonomy: LOW (propose) / MEDIUM (review) / HIGH (explicit approval).
- No approved data changed without approval + audit trail.
- No fabricated data; placeholders labeled.
- No simulated external integrations — status is `NOT_CONNECTED` until real credentials succeed.

## Security
- No secrets in source. Configure via `.env` (git-ignored); see `.env.example`.
