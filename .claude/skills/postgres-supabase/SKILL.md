---
name: postgres-supabase
description: PostgreSQL + Supabase workflow for JobTrack — migrations, RLS, triggers, RPC functions, type generation and local stack commands. Use for any schema or query change.
---
# PostgreSQL and Supabase

## Purpose
Safe, reproducible database changes with Row Level Security as the last line of defence.

## When to use
Creating/altering tables, policies, functions, indexes, storage buckets; writing non-trivial queries.

## Required workflow
1. `npm run db:start` (Docker must be running).
2. Create `supabase/migrations/<timestamp>_<name>.sql`.
3. Include: table, constraints, indexes, `updated_at` trigger, `alter table ... enable row level security`, four owner policies.
4. `npm run db:reset` (applies all migrations + `supabase/seed.sql`).
5. `npm run db:types` → regenerates `src/lib/supabase/database.types.ts`.
6. Run `npm run db:test` (pgTAP RLS tests in `supabase/tests`).
7. Update DATABASE.md.

## Best practices
- Use `(select auth.uid())` in policies (evaluated once per statement → faster).
- `security invoker` functions by default; `security definer` only with `set search_path = ''` and an explicit ownership check.
- Enums as Postgres `enum` types only when the list is stable (job status is); otherwise `text` + `check`.
- Timestamps `timestamptz`, dates `date`.

## Common mistakes
- Forgetting the `with check` clause on insert/update policies.
- Child tables that let a user attach rows to another user's parent (check parent ownership in the policy).
- Editing an applied migration instead of adding a new one.

## Validation checklist
- [ ] `db:reset` succeeds from scratch
- [ ] Types regenerated and committed
- [ ] RLS tests pass; anonymous role sees zero rows
