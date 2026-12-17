# API (backend)

NestJS 11 on Express 5, Prisma 6 on PostgreSQL 16, Zod validation, pino logs, Sentry.
Compiles to CommonJS. The root [CLAUDE.md](../../CLAUDE.md) rules apply too.

## Structure

```
src/
  main.ts               `web` process: global prefix /api, CORS for WEB_ORIGIN
  instrument.ts         Sentry, imported first
  app.module.ts         registers every module
  config/env.ts         Zod schema for every env var, validated at startup
  logger.module.ts      pino; redacts auth headers and cookies
  prisma/               PrismaService (global)
  common/
    workspace-context.ts  current workspace id (DEFAULT_WORKSPACE_ID until sign-in)
    zod-validation.pipe.ts  validates body/query with a shared schema → 400 with issues
  health/               GET /api/health (200 ok, 503 when the database is down)
  services/             GET /api/services
  incidents/
    incidents.controller.ts  GET/POST /incidents, GET/PATCH /incidents/:id, POST /:id/status
    timeline.controller.ts   GET/POST /incidents/:id/timeline (cursor paging)
    incidents.service.ts     business rules, state machine, update cadence
    timeline.service.ts
    incident.mapper.ts       Prisma row → shared response type
```

## Adding an endpoint

1. Define the input and response schemas in `packages/shared/src/schemas/` and export them
   from its `index.ts`; rebuild shared. The web app uses the same schemas.
2. Database change: edit `packages/db/prisma/schema.prisma`, create a migration, rebuild db.
3. Put the route in the feature's controller. Validate with
   `@Body(new ZodValidationPipe(schema))` / `@Query(new ZodValidationPipe(schema))` and
   `ParseUUIDPipe` for ids. Return the shared response type.
4. Put the logic in the service; map rows to responses in the feature's mapper. Controllers
   hold no logic and never return raw Prisma rows.
5. New module? Add it to `app.module.ts`.
6. Add a Vitest test for the rules (mock `PrismaService`), then smoke-test with curl.

## Rules

- **Workspace on every query:** inject `WorkspaceContext` and filter by `this.workspace.id`
  in every `where`, including updates (`updateMany({ where: { id, workspaceId } })`) so one
  workspace can never touch another's rows.
- **Rules from shared:** status moves only through `canTransition`/`nextStatuses`; cadence
  from `UPDATE_CADENCE_MINUTES`. Never duplicate these in the API.
- **Timeline (FR-6.1):** every status, severity, role and service change writes a `system`
  timeline entry in the same transaction as the change.
- **Concurrency:** guard state changes on the old value
  (`updateMany({ where: { id, status: current } })`, count 0 → 409).
- **Errors:** Nest exceptions with plain messages a person can read: `NotFoundException`
  (404), `BadRequestException` (400), `ConflictException` (409, e.g. a blocked status move).
  The web app shows `message` and per-field `issues` as they are.
- **Dates:** store `Date` (timestamptz, UTC); return ISO strings via the mapper.
- **Paging:** large lists use cursor paging (`take: N + 1`, `cursor`, `skip: 1`,
  `nextCursor`) on an indexed order, never offset (NFR-4).
- **DI and types:** inject classes with value imports (`import { PrismaService }`), not
  `import { type … }`, or decorator metadata breaks injection. Use `type` imports for
  everything else.
- **Config:** read env only through `ConfigService<Env, true>`; add new vars to `env.ts`,
  `.env.example` and `turbo.json`.
- **Logs:** use the Nest/pino logger, never `console.log`; never log secrets or tokens.
- **Coming with sign-in (M0):** session from a secure HTTP-only cookie, role guard
  (admin/member/viewer), `WorkspaceContext` read from the session, private-incident filter
  (NFR-6) and "only the IC moves status" (FR-2.1). Background jobs go to a separate
  `worker` process with pg-boss, from the same code image.

## API at a glance

| Method | Path                        | Body / query                                | Returns           |
| ------ | --------------------------- | ------------------------------------------- | ----------------- |
| GET    | /api/health                 |                                             | HealthResponse    |
| GET    | /api/services               |                                             | Service[]         |
| GET    | /api/incidents              | ?severity&status&serviceId&open=true\|false | IncidentSummary[] |
| POST   | /api/incidents              | DeclareIncidentInput                        | IncidentDetail    |
| GET    | /api/incidents/:id          |                                             | IncidentDetail    |
| PATCH  | /api/incidents/:id          | UpdateIncidentInput                         | IncidentDetail    |
| POST   | /api/incidents/:id/status   | { status }                                  | IncidentDetail    |
| GET    | /api/incidents/:id/timeline | ?cursor                                     | TimelinePage      |
| POST   | /api/incidents/:id/timeline | { content, occurredAt? }                    | TimelineEntry     |

## Commands

```sh
corepack pnpm --filter @incident/api dev         # watch mode, http://localhost:4000/api
corepack pnpm --filter @incident/api build && node apps/api/dist/main.js
corepack pnpm --filter @incident/api typecheck
corepack pnpm --filter @incident/api lint
corepack pnpm --filter @incident/api test
```

Stop the running API before `prisma generate` on Windows (EPERM on the locked engine file).
