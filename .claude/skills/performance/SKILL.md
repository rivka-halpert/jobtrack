---
name: performance
description: Performance optimization for JobTrack — query shaping, pagination, indexes, bundle size, server/client split, chart rendering. Use when a page is slow, a list grows, or before release.
---
# Performance Optimization

## Purpose
Fast screens even with thousands of jobs and years of history.

## When to use
New list/aggregate queries, new client-side libraries, pre-release review.

## Required workflow
1. Queries: select only needed columns; paginate with `range()` + `count: "exact"` (page size 20); filter/sort server-side.
2. Aggregations for analytics: fetch the minimal columns once, compute with pure functions in `src/lib/domain/analytics.ts` (O(n)); move to SQL views if n > 10k.
3. Check indexes for every new `where`/`order by` (`explain analyze` in Studio).
4. Client bundles: keep Recharts, dialogs and the kanban in client leaves; dynamic-import heavy, rarely used components.
5. Run `npm run build` and review route sizes.

## Best practices
- Parallelise independent DAL calls with `Promise.all`.
- Memoise per-request reads with React `cache()` (`getUser`, `getSettings`).
- Avoid N+1: join related rows in one Supabase select (`company:companies(name)`).

## Common mistakes
- Fetching all jobs to show one page.
- Rendering charts on the server with huge datasets passed as props.
- Waterfalls of sequential awaits in pages.

## Validation checklist
- [ ] No page issues more than a handful of queries
- [ ] Lists paginate
- [ ] `npm run build` has no oversized client chunks warning
