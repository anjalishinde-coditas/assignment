# ADR 0001: One TypeScript monorepo with pnpm workspaces and Turborepo

- Status: accepted
- Date: 2026-12-17

## Context

One developer builds and runs the whole MVP: an API, a worker, a web app and, in phase 2,
a mobile app. Types, enums and validation rules (severity, incident status, roles) must
match across all of them.

## Decision

Use a single repository with pnpm workspaces and Turborepo:

- `apps/api` (NestJS) and `apps/web` (React + Vite). Other apps are added when a milestone
  needs them.
- `packages/shared` (types, enums, Zod schemas), `packages/db` (Prisma),
  `packages/ui` (shadcn/ui components), `packages/config` (ESLint and TypeScript presets).
- `shared` and `db` are built with tsup to CommonJS and ESM, so both NestJS (CommonJS)
  and Vite (ESM) consume them. `ui` is consumed as TypeScript source by Vite.

## Consequences

- A rule is written once and both sides use it.
- Turborepo caches builds, lint, typecheck and tests, keeping CI fast.
- Packages must be built before the apps that use them; `turbo` handles the order.
