---
name: web-security
description: Web application security checklist for JobTrack — OWASP top 10 as it applies here, secrets, RLS, SSRF, uploads, rate limiting, safe errors, audit log. Use for security reviews and when touching auth, files, URLs or secrets.
---
# Web Application Security

## Purpose
Protect a private job-search database containing CVs and personal contacts.

## When to use
Before closing each phase; whenever code touches auth, input parsing, files, outbound requests or secrets.

## Required workflow
1. Secrets: only in env; `NEXT_PUBLIC_*` limited to Supabase URL + publishable/anon key and app URL. `git grep -nE "sk-ant|service_role|re_[A-Za-z0-9]{10}"` returns nothing.
2. AuthZ: RLS on all tables + storage; server actions call `requireUser()`.
3. Input: Zod on the server for every action; URLs restricted to http(s); lengths capped.
4. Output: React escapes by default — never use `dangerouslySetInnerHTML` with user/AI content.
5. SSRF: `src/lib/extract/ssrf.ts` for every server-side fetch of user URLs.
6. Rate limit: `rateLimit(key, limit, windowMs)` on login, recovery, AI, extraction.
7. Errors: `toSafeError()` maps to localized generic messages; `logger` redacts known sensitive keys.
8. Audit: `audit()` for auth, CV, snapshot, delete and settings operations.

## Best practices
- CSRF: server actions are POST-only and Next checks Origin; route handlers that mutate must also check it.
- Security headers in `next.config.ts` (frame DENY, nosniff, referrer policy, permissions policy).
- Least privilege: admin client only inside cron.

## Common mistakes
- Logging request bodies.
- Returning Postgres error messages to the client.
- `next` redirect parameters that allow `//evil.com`.

## Validation checklist
- [ ] Run `/security-review` on the diff
- [ ] RLS tests pass
- [ ] SSRF, upload and redirect unit tests pass
