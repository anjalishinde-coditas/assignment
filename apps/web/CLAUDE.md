# Web app (frontend)

React 19 + Vite 6, React Router 7, TanStack Query 5, Tailwind CSS 4, shadcn/ui components
from `@incident/ui`. The root [CLAUDE.md](../../CLAUDE.md) rules apply too.

## Structure

```
src/
  main.tsx              QueryClient (no retry on 4xx) + RouterProvider
  router.tsx            routes; dashboard eager, other pages lazy-loaded
  index.css             imports tailwindcss + @incident/ui/globals.css
  components/
    layout/app-shell.tsx  top bar, nav, ApiStatus, <main id="main">
    timestamp.tsx         every time on screen (local, UTC on hover, NFR-12)
    query-status.tsx      Loading, QueryError (with retry)
  hooks/use-now.ts      ticking clock for relative times
  lib/
    api-client.ts       apiRequest, ApiError, fieldErrors: the only place that calls fetch
    format.ts           formatTime, formatLocal, formatRelative, formatUtc (Intl only)
  features/<feature>/
    <feature>-api.ts      typed API calls: apiRequest(path, { schema, … })
    <feature>-queries.ts  query keys + useQuery/useMutation hooks
    labels.ts             display text for enums (if needed)
    components/           components only this feature uses
    pages/                routed screens, named <name>-page.tsx
  routes/not-found.tsx
```

Current features: `incidents` (dashboard, incident page, declare), `services`
(catalogue for forms and filters), `health` (API status dot).

## Adding a screen or API call

1. Make sure the schema exists in `packages/shared` (add it there first, then build it).
2. Add the call to `features/<x>/<x>-api.ts`, passing the shared schema as `schema`. Never
   call `fetch` directly or cast a response; `apiRequest` parses and throws `ApiError`.
3. Add a hook in `<x>-queries.ts`. Query keys come from the feature's key factory
   (`incidentKeys.detail(id)` …). Mutations update or invalidate the keys they affect in
   `onSuccess`; do not refetch by hand in components.
4. Build the page in `pages/`, pieces in `components/`. Register the page in `router.tsx`
   with `lazy:` unless it is the landing page.
5. Add a nav link in `app-shell.tsx` only when the screen exists.

## Rules

- **Where components go:** knows about incidents → `features/incidents/components`; used
  across features but app-specific → `src/components`; generic with no domain knowledge →
  `packages/ui` (export it from `packages/ui/src/index.ts`). Do not import another feature's
  `components/` or `pages/`; share through its `-api.ts`/`-queries.ts` hooks or move the piece up.
- **Server state** lives in TanStack Query only. Local UI state in `useState`. Filters that
  should survive reload or be shareable live in the URL (`useSearchParams`). No global store.
- **Forms:** plain controlled inputs. Validate on submit with the same shared Zod schema the
  API uses, then show server 400s per field with `fieldErrors(error)`. Link errors to fields
  with `aria-describedby` and `aria-invalid`.
- **Every query shows three states:** `Loading`, `QueryError` with retry, and an empty state.
- **Times:** always through `<Timestamp>`; never `toLocaleString` in components.
- **Styling:** Tailwind classes with theme tokens (`bg-primary`, `text-muted-foreground`,
  `bg-warning`…), not raw hex. Combine classes with `cn()`. Variants via `cva` in `packages/ui`.
  Theme tokens live in `packages/ui/src/styles/globals.css`.
- **Severity colours:** SEV1 destructive, SEV2 warning, SEV3/SEV4 secondary, always with the
  text label. Status shows a dot plus the word.
- **Phone first** for declare, updates and action items (NFR-10): layouts stack below `sm`,
  wide tables scroll inside their box, targets ≥ 44 px.
- **Accessibility:** labelled inputs, `role="alert"` for errors, `role="status"` for loading,
  `aria-label` on icon-only buttons, decorative SVGs `aria-hidden`.
- **Live data:** polling (`refetchInterval`) until Socket.IO lands in M3; then the socket
  invalidates the same query keys and the intervals are removed.
- **Lightweight:** no new dependency without asking. `zod` is reached through
  `@incident/shared`; the app has no direct zod dependency (see the `Schema<T>` type in
  `api-client.ts`). Check `vite build` output: main chunk should stay near 145 kB gzipped.

## Gotchas

- Do not use Vite's `loadEnv` on the root `.env`: it picks up `NODE_ENV=development` and
  makes production builds ship React's development code. `vite.config.ts` reads only `PORT`.
- The dev server runs on :5190 and proxies `/api` to the API port from the root `.env`.
- `react-refresh/only-export-components` warns when a file exports both components and
  non-components; keep hooks and constants in their own files.

## Commands

```sh
corepack pnpm --filter @incident/web dev        # http://localhost:5190
corepack pnpm --filter @incident/web typecheck
corepack pnpm --filter @incident/web lint
corepack pnpm --filter @incident/web test
corepack pnpm --filter @incident/web build
```
