---
name: deployment-cicd
description: Deployment and CI/CD for JobTrack — environment variables, GitHub Actions, Supabase cloud project linking and migrations, Vercel deployment and cron, backups. Use when preparing a release or changing infrastructure.
---
# Deployment and CI/CD

## Purpose
Repeatable, safe releases of JobTrack to Vercel + Supabase.

## When to use
Changing env vars, CI, cron, deployment config, or releasing.

## Required workflow
1. Update `.env.example` (with Hebrew comments) for any new variable.
2. CI (`.github/workflows/ci.yml`) must stay green: typecheck, lint, unit tests, build.
3. Supabase cloud: `npx supabase link --project-ref <ref>` → `npx supabase db push` (migrations), configure Auth URLs (site URL + `/auth/callback`), disable sign-ups, create the owner user.
4. Vercel: import repo, set env vars (Production + Preview), `vercel.json` cron for `/api/cron/reminders`, set `CRON_SECRET`.
5. Smoke test after deploy: login, dashboard loads, create + delete a test job.

## Best practices
- Preview deployments use a separate Supabase project (never production data).
- Migrations are forward-only; destructive changes in two steps (deprecate, then drop).
- Keep `README.md` deployment section current (Hebrew).

## Common mistakes
- Forgetting to add the production URL to Supabase redirect URLs (recovery emails break).
- Putting the service-role key in a `NEXT_PUBLIC_` variable.
- Pushing to a remote without the user's approval.

## Validation checklist
- [ ] `npm run build` passes locally with production-like env
- [ ] All env vars present in Vercel
- [ ] Cron endpoint returns 401 without the secret and 200 with it
