---
name: automated-testing
description: Testing strategy for JobTrack — Vitest unit tests, React Testing Library component tests, Playwright E2E against local Supabase (desktop + mobile). Use when adding features or fixing bugs.
---
# Automated Testing

## Purpose
Confidence that every phase still works; regressions are caught before commit.

## When to use
Every feature and every bug fix (write the failing test first for bugs).

## Required workflow
1. Unit: `src/**/*.test.ts` — domain logic, validation, AI (mock provider), extraction helpers, file validation. Run `npm test`.
2. Component: `src/**/*.test.tsx` with jsdom — RTL/LTR rendering, forms.
3. E2E: `e2e/*.spec.ts`. Prereqs: `npm run db:start`, `npm run e2e:setup` (creates the E2E user from `.env.test` values), then `npm run test:e2e`. Projects: `desktop-chromium`, `mobile` (Pixel 7).
4. Before each commit: `npm run typecheck && npm run lint && npm test`.

## Best practices
- Test behaviour through the public function/UI, not internals.
- Deterministic time: pass `now` into domain functions instead of calling `new Date()` inside them.
- E2E uses unique names (`E2E Company <timestamp>`) so runs don't collide.
- Fixtures for uploads live in `e2e/fixtures/` (tiny generated PDF).

## Common mistakes
- Tests hitting real AI/email providers.
- Claiming tests passed without running them.
- Shared state between E2E tests without `test.describe.serial`.

## Validation checklist
- [ ] `npm test` green, output quoted in the report
- [ ] `npm run test:e2e` green when Supabase is running
- [ ] New logic has at least one negative/edge-case test
