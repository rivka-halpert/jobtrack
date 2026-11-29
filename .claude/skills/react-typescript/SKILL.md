---
name: react-typescript
description: React 19 + strict TypeScript conventions for JobTrack components, hooks, forms and types. Use when writing or reviewing any .tsx/.ts file in src/.
---
# React and TypeScript Development

## Purpose
Type-safe, readable React code that matches the rest of the codebase.

## When to use
Any component, hook, form or type you write in `src/`.

## Required workflow
1. Derive DB row types from `src/lib/supabase/database.types.ts` (`Tables<"jobs">`), never hand-write them.
2. Derive form types from Zod schemas (`z.infer<typeof jobSchema>`).
3. Forms: `<form action={serverAction}>` + `useActionState` for result and pending state; show field errors from `ActionResult.fieldErrors`.
4. Lists: stable `key` (row id), never array index.

## Best practices
- `strict: true`, no `any` (use `unknown` + narrowing). No non-null `!` on external data.
- Components: one exported component per file in `src/components/<area>/`, props typed with an interface named `<Component>Props`.
- Prefer composition over boolean-prop explosions.
- Use `useTransition` for non-form async actions (status change, delete).

## Common mistakes
- Passing Date objects or functions from Server to Client Components (serialise to ISO strings).
- Calling server actions inside `useEffect` without handling errors.
- Duplicating enums — the job status list lives only in `src/lib/domain/status.ts`.

## Validation checklist
- [ ] `npm run typecheck` and `npm run lint` clean
- [ ] No `any`, no `@ts-ignore`
- [ ] Component has loading / empty / error handling where it fetches or mutates
