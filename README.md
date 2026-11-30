# JobTrack

**English** | [עברית](README.he.md)

### 🔗 Live demo: **[jobtrack-taupe-eta.vercel.app](https://jobtrack-taupe-eta.vercel.app)**

Sign up with your email (a confirmation link is sent), then try it in Hebrew or English. Each account is private. AI features are limited to the owner's account; everything else is available to all users.

A private, full-stack job-search tracker: jobs and applications, CV versions, companies and contacts, interviews, automatic follow-up reminders, AI-assisted job extraction, and analytics. Fully bilingual: **Hebrew (right-to-left)** and **English (left-to-right)**.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![React](https://img.shields.io/badge/React-19-61dafb) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6) ![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e) ![Tests](https://img.shields.io/badge/tests-unit%20%7C%20DB%20%7C%20E2E-brightgreen)

## Screenshots

| Dashboard (Hebrew, RTL) | Dashboard (English, LTR) |
| --- | --- |
| ![Dashboard in Hebrew](docs/screenshots/dashboard-he.png) | ![Dashboard in English](docs/screenshots/dashboard-en.png) |
| **Jobs — table view** | **Jobs — kanban view** |
| ![Jobs table](docs/screenshots/jobs-table-he.png) | ![Kanban board](docs/screenshots/kanban-he.png) |
| **Analytics** | **Status history of an application** |
| ![Analytics](docs/screenshots/analytics-he.png) | ![Status history](docs/screenshots/job-history-he.png) |
| **Interviews timeline** | **Add a job from a link (optional AI)** |
| ![Interviews](docs/screenshots/interviews-he.png) | ![Add job](docs/screenshots/add-job-he.png) |

<p align="center">
  <img src="docs/screenshots/mobile-dashboard-he.png" alt="Mobile dashboard" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-jobs-he.png" alt="Mobile jobs list" width="260" />
</p>

<sub>Screenshots use a fictional demo account (`npm run demo:seed` → `npm run screenshots`); all companies and people are invented.</sub>

---

## Features

| Area | What it does |
| --- | --- |
| **Jobs** | CRUD with table, card and **kanban** views; search, filters, sorting, pagination; duplicate detection (normalized URLs incl. LinkedIn job IDs, or same title at the same company) |
| **Add a job 3 ways** | Manual form · **from a URL** (SSRF-safe fetch, schema.org `JobPosting` JSON-LD, login-wall/bot-block detection) · **from a file or screenshot** (PDF, DOCX, PNG/JPG with OCR). Extracted data always lands in an editable form — nothing is saved without confirmation |
| **Application status** | 15 statuses; every change is recorded with previous/new status, timestamp and an optional note (enforced by a database trigger) |
| **CV manager** | Hebrew/English versions, tags, default version, preview/download via short-lived signed URLs. Attaching a CV to an application stores an **immutable snapshot** (byte copy + SHA-256), so editing or deleting a version never changes history |
| **Interviews** | Timeline, questions & answers, preparation documents, feedback and improvement points |
| **Follow-ups** | Configurable 3/5/7-day reminders, planned automatically on submission and cancelled when the employer responds; tasks and custom reminders |
| **Message drafts** | Personalized follow-up drafts (AI or template) in Hebrew or English — **copy/approve only; the app never sends messages to third parties** |
| **Notifications** | In-app + email (Resend), deduplicated by design, with user preferences and a secured cron endpoint |
| **Dashboard & analytics** | KPIs, response/interview/offer rates, average response time, by source/category, monthly performance, date ranges — all computed from real records |
| **AI control** | Per-action "Use AI" choice, a saved default, and a model tier (accurate vs. economy). AI never runs in the background |
| **Accounts** | Single-owner mode or open self-service sign-up with mandatory email confirmation (cross-device `token_hash` links), per-IP rate limits, and AI restricted to approved emails. Every user's data is isolated by Row Level Security |

## Tech stack

- **Frontend:** Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui (Base UI) in RTL mode, Recharts
- **Backend:** Next.js Server Actions & Route Handlers, Zod validation
- **Data:** Supabase — PostgreSQL with **Row Level Security** on every table, Auth, private Storage buckets
- **AI:** Anthropic Claude behind a provider abstraction (structured JSON outputs validated with Zod, refusal fallback, cost controls); deterministic mock for tests
- **Email:** Resend behind an `EmailSender` interface
- **Testing:** Vitest + React Testing Library, pgTAP (database/RLS), Playwright (desktop + mobile)
- **CI:** GitHub Actions (typecheck, lint, unit tests, build, database tests)

## Architecture highlights

```
Browser → proxy.ts (session refresh, optimistic redirect)
        → Server Components (read)  /  Server Actions (write)
        → server-only data access layer
        → Postgres + RLS  ·  Auth  ·  private Storage
Pure business rules (analytics, follow-up planning, duplicates, notifications) live in src/lib/domain and are unit-tested.
```

- **Defense in depth:** proxy redirect → `requireUser()` in every action (JWT verified by Supabase) → RLS in the database. Cross-user isolation is verified by pgTAP tests.
- **Tamper-proof history:** status changes are written by a `SECURITY DEFINER` trigger; users cannot insert or edit history rows.
- **Secure file handling:** file type detected from magic bytes (not extensions), size limits, randomized storage keys, signed URLs (120 s).
- **SSRF protection** for URL extraction: DNS resolution to public IPs only, re-checked on every redirect, with timeout and size caps.
- **Real RTL:** typed dictionaries (a missing English key is a compile error), `<html dir>` set on the server, logical CSS utilities only, bidi isolation for mixed Hebrew/English text.
- **Rate limiting, audit log, security headers, safe error messages, redacted logging.**

Architecture decisions are documented as ADRs in [ARCHITECTURE.md](ARCHITECTURE.md) (Hebrew).

## Testing

| Layer | Tool | Scope |
| --- | --- | --- |
| Unit & component | Vitest + Testing Library | Domain logic, validation, file sniffing, SSRF, extraction, AI mock, RTL/LTR rendering |
| Database | pgTAP | RLS isolation, triggers, immutable snapshots, anonymous access denied |
| End-to-end | Playwright | Login → company → job → CV upload → snapshot → status change → interview → follow-up → dashboard; language switch; mobile layout without horizontal overflow |

## Running locally

Requirements: Node.js 20.9+, Docker Desktop.

```bash
npm install
npm run db:start          # local Supabase in Docker; prints the keys
cp .env.example .env.local  # fill in the Supabase URL/keys
npm run user:create -- you@example.com "a-strong-password1"
npm run dev               # http://localhost:3000
```

AI (`ANTHROPIC_API_KEY`) and email (`RESEND_API_KEY`) are optional — the app degrades gracefully without them. Full setup and deployment guide (Hebrew): [README.he.md](README.he.md).

## Project documentation (Hebrew)

[ARCHITECTURE.md](ARCHITECTURE.md) · [DATABASE.md](DATABASE.md) · [TESTING.md](TESTING.md) · [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) · [CHANGELOG.md](CHANGELOG.md)

## Development process

Built with [Claude Code](https://claude.com/claude-code) as an AI pair programmer, including project-specific agents and skills (see [`.claude/`](.claude) and [docs/CLAUDE_CAPABILITIES.md](docs/CLAUDE_CAPABILITIES.md)).
