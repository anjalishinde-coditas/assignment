# Incident management app

One pilot team runs an incident from declaration to postmortem in the web app and Slack.
Built by one developer in milestones M0 to M9 (see the implementation plan). Internal use,
one company, but every record carries `workspace_id` so it can go multi-tenant later.

Detailed rules per side:

- Frontend: [apps/web/CLAUDE.md](apps/web/CLAUDE.md)
- Backend: [apps/api/CLAUDE.md](apps/api/CLAUDE.md)

## Guiding rules

- **Keep it lightweight.** Do not add a library when a few lines of code or a native element
  will do. No form, icon, date or state library; native `<select>`, plain React state,
  `Intl` for dates, inline SVG icons. Ask before adding any dependency.
- **One contract.** Request and response shapes live once in `packages/shared` as Zod
  schemas. The API validates input with them; the web app parses every response with them.
  Never redefine an API type in `apps/web` or `apps/api`.
- **Build in vertical slices.** A feature is shared schema, then database, then API, then
  web, in that order, and it is not done until the web screen calls the real API.
- **Follow the design.** Screens follow the design canvas
  (https://claude.ai/artifact/YT96SJSYcwBWWmKPzo2ZbN): dashboard, live incident page,
  declare (phone first), postmortem. Light look, blue primary, red only for SEV1 and
  "Declare incident".
- **No fake data on screens.** If a part of the design needs a later milestone (roles,
  paging, Slack, action items), leave it out rather than mocking it.
- Name requirement IDs (FR-x.y, NFR-x) in comments and pull requests where code meets one.

## Repository layout

```
apps/api         NestJS REST API              → apps/api/CLAUDE.md
apps/web         React + Vite web app (PWA)   → apps/web/CLAUDE.md
packages/shared  Zod schemas, enums, incident state machine (built with tsup, CJS + ESM)
packages/db      Prisma schema, migrations, seed, DEFAULT_WORKSPACE_ID
packages/ui      Generic shadcn/ui components and theme tokens (consumed as TS source)
packages/config  ESLint and TypeScript presets
docs/adr         One architecture decision record per major choice
```

### What goes where

| Code                                                       | Place                        |
| ---------------------------------------------------------- | ---------------------------- |
| API request/response shape, enum, business rule used twice | `packages/shared`            |
| Table, column, migration                                   | `packages/db`                |
| Generic UI (no incident knowledge): Button, Badge, Table…  | `packages/ui`                |
| App-wide web piece: layout, Timestamp, Loading/QueryError  | `apps/web/src/components`    |
| Anything that knows about one feature                      | `apps/web/src/features/<x>/` |

## Commands

Node 22, pnpm 9 through Corepack. In Git Bash on this machine `pnpm` is not on PATH: use
`corepack pnpm …`. Root scripts that call `pnpm` internally (`db:deploy`, `db:seed`) fail
there, so run the package's own script instead.

```sh
corepack pnpm install
docker compose up -d postgres                                   # PostgreSQL 16 on :54320
cd packages/db && corepack pnpm exec prisma migrate deploy      # apply migrations
cd packages/db && corepack pnpm exec prisma db seed             # workspace + 5 services
corepack pnpm --filter @incident/shared --filter @incident/db build   # after changing them
corepack pnpm --filter @incident/api dev                        # API on :4000/api
corepack pnpm --filter @incident/web dev                        # web on :5190, proxies /api
corepack pnpm -r lint | typecheck | test                        # before every commit
corepack pnpm exec prettier --write apps packages               # format
```

- After editing `packages/shared` or `packages/db`, rebuild them: the apps read their `dist`.
- On Windows, `prisma generate` fails with EPERM while the API is running (the engine file
  is locked). Stop the API first.

## Database

- Prisma migrations only, never manual changes. Create one with `prisma migrate dev`, or,
  without a database, `prisma migrate diff --from-schema-datamodel <old> --to-schema-datamodel prisma/schema.prisma --script`.
- Every table: `id` UUID, `workspace_id`, `created_at`, `updated_at`; snake_case names via
  `@map`; timestamps `timestamptz(3)` in UTC (NFR-12).
- Filter every query by workspace. Private incidents (NFR-6) must be filtered in one
  repository layer once sign-in and roles exist.
- Audit log table is INSERT-only for the app role (NFR-7) when it lands.

## Code standards

- TypeScript strict everywhere, `noUncheckedIndexedAccess` on. No `any`.
- `import { type X }` for type-only imports (lint enforces inline type imports).
- File names kebab-case; named exports only, no default exports (except config files).
- Prettier: single quotes, trailing commas, width 100, semicolons. LF line endings.
- Comments say why, not what; a short JSDoc on each exported function or component.
- Tests: Vitest next to the code (`*.test.ts`). Test rules and edge cases (state machine,
  permissions, formatting), not framework glue. Playwright for main flows later.
- Accessibility (NFR-11, WCAG 2.1 AA): real `<button>`, `<a>`, `<label>`; colour never the
  only signal; touch targets ≥ 44 px; check new screens with axe-core and on a phone.

## Working conventions

- One task = one short-lived branch = one pull request that passes CI before merging to
  `main`. Branches `feat/m2-declare-incident`, `fix/...`; squash merge.
- Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`.
- Commit or push only when asked.
- Definition of done: merged, tests pass, deployed to staging, requirement IDs in the PR,
  new screens checked with axe-core and on a phone browser.
- Secrets never in the repo: local `.env` from `.env.example`; AWS Secrets Manager in cloud.
  New env vars go in `.env.example`, `apps/api/src/config/env.ts` and `turbo.json`.
- One short ADR in `docs/adr/` per major choice.
- Keep `README.md` and these CLAUDE.md files current when structure or commands change.
- Session logs: export each Claude session with `/export` as `sessions/sessN.md` and push
  one file per session; never merge session files.

## Status (2026-12-17)

Done: monorepo, health check, services list, incidents (declare, list with filters,
detail, status changes, edit impact/hypothesis), timeline with paging and notes, web
dashboard, incident page and declare screen.

Not yet: Google sign-in and role guard (so no private-incident filter and no "only the IC
moves status" rule), incident roles, Socket.IO live updates (screens poll for now), Slack,
Meet, paging, action items, status updates, postmortem, search, AWS infrastructure.
