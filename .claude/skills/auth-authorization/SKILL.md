---
name: auth-authorization
description: Supabase Auth + single-user authorization in JobTrack — login, logout, password recovery, session refresh in proxy.ts, requireUser(), ALLOWED_EMAILS. Use when touching anything auth-related.
---
# Authentication and Authorization

## Purpose
Only the owner can ever see JobTrack data.

## When to use
Login/logout/recovery flows, protected routes, server actions, route handlers, cron endpoints.

## Required workflow
1. Session cookies are refreshed in `src/proxy.ts` via `updateSession()` (`src/lib/supabase/proxy.ts`), which also redirects anonymous users to `/login`.
2. Every server action / route handler calls `requireUser()` (`src/lib/auth.ts`) — it uses `supabase.auth.getUser()` (verifies the JWT with Supabase), never `getSession()` alone.
3. `ALLOWED_EMAILS` (comma-separated) restricts which authenticated users may use the app; others are signed out.
4. Sign-ups are disabled (`enable_signup: false`); the owner is created with `npm run user:create`.
5. Password recovery: `/forgot-password` → email link → `/auth/callback?code=…&next=/reset-password` → `updateUser({ password })`.

## Best practices
- Same generic error for "unknown email" and "wrong password".
- Rate-limit login and recovery (`src/lib/rate-limit.ts`).
- Redirect targets (`next`) must be relative paths starting with `/` and not `//`.

## Common mistakes
- Trusting the proxy as the only check.
- Open redirects through the `next` parameter.
- Revealing whether an email exists in the recovery flow.

## Validation checklist
- [ ] Logged-out request to `/jobs` → 307 to `/login`
- [ ] Server action called without session → `unauthorized` result
- [ ] Recovery page shows the same success message for any email
