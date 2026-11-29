---
name: responsive-ui
description: Responsive, mobile-first UI rules and design system for JobTrack (shadcn/ui on Base UI, Tailwind v4 tokens, sidebar + mobile nav). Use when building or restyling any screen.
---
# Responsive UI Design

## Purpose
A consistent premium SaaS interface that works from 360px phones to wide desktops.

## When to use
Any new screen, component or layout change.

## Required workflow
1. Start from the 375px layout, then add `md:` / `lg:` enhancements.
2. Use `PageHeader` (title + description + primary action) at the top of every screen.
3. Use shadcn primitives from `src/components/ui`; add new ones with `npx shadcn@latest add <name>` (components.json has `rtl: true`, so generated classes are logical).
4. Data lists: `Table` on `md+`, stacked `Card`s below `md` (see `JobsTable`).
5. Provide `Skeleton` loading and `EmptyState` components.

## Best practices
- Tokens only (`bg-card`, `text-muted-foreground`, `border`), no raw colours.
- Containers: `mx-auto w-full max-w-7xl px-4 md:px-6`.
- Touch targets ≥ 40px on mobile (`h-10` buttons in mobile nav and forms).
- Inputs `text-base md:text-sm` to avoid iOS zoom.

## Common mistakes
- Fixed widths causing horizontal scroll; long URLs without `break-all`/`truncate`.
- Hover-only affordances unusable on touch.
- Charts without a fixed-height parent (Recharts collapses to 0).

## Validation checklist
- [ ] No horizontal overflow at 375px (`document.documentElement.scrollWidth <= innerWidth`)
- [ ] Keyboard navigation works through the screen
- [ ] Looks right in both he (RTL) and en (LTR)
