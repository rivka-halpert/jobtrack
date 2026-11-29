---
name: accessibility
description: Accessibility (WCAG 2.2 AA) rules for JobTrack in both Hebrew and English — semantics, keyboard, focus, labels, contrast, charts, live regions. Use when building or reviewing any UI.
---
# Accessibility

## Purpose
Usable with keyboard, screen readers (NVDA/VoiceOver in Hebrew and English) and on small screens.

## When to use
Every component and screen.

## Required workflow
1. Semantic landmarks: `header`, `nav` (with `aria-label`), `main`, one `h1` per page.
2. Every input has a `<Label htmlFor>`; errors linked with `aria-describedby` and `aria-invalid`.
3. Icon-only buttons have `aria-label` (translated).
4. Toasts (sonner) announce results; form errors are also rendered inline.
5. Charts: provide a visually-hidden table or text summary of the data.
6. Add a "skip to content" link in the app shell.

## Best practices
- Don't remove focus outlines; shadcn components provide `focus-visible:ring`.
- `lang` and `dir` on `<html>` always match the UI language; mixed-language fragments get `lang` when long.
- Colour is never the only carrier of meaning (status badges have text).
- Respect `prefers-reduced-motion`.

## Common mistakes
- Clickable `div`s; cards that are links without an accessible name.
- Placeholder used as label.
- Kanban drag-and-drop without a keyboard alternative (JobTrack uses a status select on each card).

## Validation checklist
- [ ] Tab through the screen: logical order, visible focus, no traps
- [ ] Testing Library queries by role/label succeed (that also proves labelling)
- [ ] Contrast checked for muted text on cards
