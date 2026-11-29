@AGENTS.md

# JobTrack — instructions for Claude Code

- The user communicates in **Hebrew**. All explanations, reports and user-facing docs (README, ARCHITECTURE, DATABASE, DEVELOPMENT_PLAN, TESTING, CHANGELOG) are written in Hebrew. Code, identifiers and DB fields are in English.
- Stack: Next.js 16 (App Router, `src/proxy.ts`), React 19, strict TypeScript, Tailwind v4, shadcn/ui (Base UI, `rtl: true`), Supabase (Postgres + Auth + Storage), Vitest + Testing Library + Playwright.
- Read `node_modules/next/dist/docs/` before using a Next.js API you are not sure about.
- Layering: page (Server Component) → `actions.ts` (server actions) → `src/lib/data` (server-only DAL) → Postgres with RLS. Pure rules in `src/lib/domain` (unit tested).
- Project agents live in `.claude/agents`, project skills in `.claude/skills`; see `docs/CLAUDE_CAPABILITIES.md`.
- UI text only through `src/lib/i18n/dictionaries`. Logical CSS only (`ms/me/ps/pe/start/end`).
- Never send external messages or applications automatically. AI output is always confirmed by the user before saving.
- Never commit `.env*` (except `.env.example`), CV files, or secrets. Never push without explicit approval.
- Before each commit: `npm run typecheck && npm run lint && npm test`. Never claim tests passed unless they ran.

## Commands
- `npm run dev` — dev server (http://localhost:3000)
- `npm run db:start` / `db:stop` / `db:reset` / `db:types` / `db:test` — local Supabase
- `npm run user:create -- <email> <password>` — create the owner user (local or cloud, uses service role)
- `npm test` / `npm run test:e2e`
