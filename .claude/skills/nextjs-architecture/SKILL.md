---
name: nextjs-architecture
description: Next.js 16 App Router architecture rules for JobTrack — routing groups, Server Components vs Client Components, server actions, proxy.ts, data access layer. Use when adding a route, page, layout, server action or route handler.
---
# Next.js Application Architecture

## Purpose
Keep every route consistent with the JobTrack layering and with Next.js 16 conventions (which differ from older versions).

## When to use
Adding or restructuring any route, layout, server action, route handler, or the proxy.

## Required workflow
1. Read the matching guide in `node_modules/next/dist/docs/01-app/` (e.g. `01-getting-started/07-mutating-data.md`, `03-api-reference/03-file-conventions/proxy.md`).
2. Place the route: `src/app/(auth)/*` for public auth screens, `src/app/(app)/*` for authenticated screens, `src/app/api/*` for machine endpoints (cron).
3. Page = async Server Component that calls DAL functions from `src/lib/data`. `params` and `searchParams` are Promises — `await` them.
4. Mutations = `actions.ts` with `"use server"`, returning `ActionResult<T>` (`src/lib/actions.ts`), calling `requireUser()` first.
5. Add `loading.tsx` for slow segments and rely on `src/app/(app)/error.tsx` for errors.
6. `cacheComponents` is disabled (ADR-002): pages are dynamic per request.

## Best practices
- Keep `"use client"` at leaves; pass serialisable props only.
- Revalidate with `revalidatePath()` after mutations.
- Read the session once per request through `getUser()` (memoised with React `cache`).

## Common mistakes
- Naming the file `middleware.ts` (it is `proxy.ts` in Next 16).
- Treating `cookies()`/`headers()`/`params` as synchronous.
- Importing `src/lib/data/*` into a client component (they import `server-only` and will fail the build).

## Validation checklist
- [ ] `npm run typecheck` passes
- [ ] `npm run build` passes
- [ ] Route is unreachable when logged out (proxy redirect + `requireUser()`)
