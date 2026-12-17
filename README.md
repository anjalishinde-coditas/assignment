# Incident management app

Declare, run and review incidents in a web app and Slack. Architecture decisions are in
[docs/adr](docs/adr/).

## Repository layout

```
apps/
  api/        NestJS backend (REST API)
  web/        React + Vite web app
packages/
  shared/     Types, enums (severity, status, roles), Zod schemas
  db/         Prisma schema, migrations, seed data
  ui/         Shared React components on shadcn/ui
  config/     ESLint and TypeScript presets
docs/         Architecture decisions
```

## Requirements

- Node.js 22 (`.nvmrc`)
- pnpm 9, through Corepack: `corepack enable` (or prefix commands with `corepack`)
- Docker, for the local PostgreSQL

## First run

```sh
pnpm install
cp .env.example .env
pnpm db:up          # start PostgreSQL 16 in Docker
pnpm db:deploy      # apply migrations
pnpm db:seed        # create the default workspace
pnpm dev            # API on :4000, web on :5190
```

Open http://localhost:5190. The dashboard shows the API and database health.

## Scripts

| Command           | What it does                                          |
| ----------------- | ----------------------------------------------------- |
| `pnpm dev`        | Run all apps in watch mode                            |
| `pnpm build`      | Build every package and app                           |
| `pnpm lint`       | ESLint everywhere                                     |
| `pnpm typecheck`  | TypeScript, no emit                                   |
| `pnpm test`       | Vitest everywhere                                     |
| `pnpm format`     | Prettier                                              |
| `pnpm db:migrate` | Create and apply a new migration from `schema.prisma` |
| `pnpm db:studio`  | Open Prisma Studio                                    |

## Code layout

The API contract lives in `packages/shared` (Zod schemas, state machine). The API validates
input with it and the web app parses every response with it, so the two cannot drift.

```
apps/api/src/
  common/        WorkspaceContext, ZodValidationPipe
  <feature>/     module, controller, service (+ mapper, tests)
apps/web/src/
  components/    app-wide pieces: layout, Timestamp, Loading/QueryError
  lib/           api-client (one fetch wrapper), format
  features/<feature>/
    <feature>-api.ts      typed calls to the API
    <feature>-queries.ts  TanStack Query keys and hooks
    components/           pieces only this feature uses
    pages/                routed screens (lazy-loaded in router.tsx)
packages/ui/     generic components with no domain knowledge (Button, Badge, Table, Input…)
```

A component that knows about incidents stays in `features/incidents`. Move it to
`packages/ui` only when it is generic.

## Conventions

- One short-lived branch and one pull request per task: `feat/m2-declare-incident`, `fix/...`;
  squash merge.
- Conventional Commits (`feat:`, `fix:`, `chore:`).
- Database changes through Prisma migrations only.
- Secrets never in the repo: local `.env` from `.env.example`, AWS Secrets Manager in the cloud.
- One ADR in `docs/adr/` per major choice.
