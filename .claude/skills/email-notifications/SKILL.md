---
name: email-notifications
description: In-app and email notifications in JobTrack — reminder generation, deduplication, Resend email sending, user preferences, cron endpoint. Use when changing reminders, notifications or emails.
---
# Email Notifications

## Purpose
Timely reminders (follow-ups, interviews, overdue tasks, custom) without duplicates and without ever emailing third parties.

## When to use
`src/lib/domain/notifications.ts`, `src/lib/email/*`, `src/app/api/cron/reminders`, settings screen.

## Required workflow
1. Pure planning: `planNotifications(now, reminders, interviews, tasks, prefs)` returns candidate notifications with a deterministic `dedupe_key` (e.g. `reminder:<id>`, `interview24h:<id>`, `task-overdue:<id>:<date>`).
2. Persist with `insert … on conflict (user_id, dedupe_key) do nothing` — the unique index is the dedupe guarantee.
3. Email only notifications whose `email_status = 'pending'` and whose type is enabled in `user_settings.notification_prefs`; set `email_status` to `sent`/`failed`/`skipped`.
4. Emails go only to the account owner's own address.
5. Cron `/api/cron/reminders` (Bearer `CRON_SECRET`) runs the pipeline for all users with the admin client; the app layout runs the in-app part for the current user.

## Best practices
- Email provider behind `EmailSender` interface (`resend.ts`, `console.ts` for dev/tests).
- No CV content or notes in emails — title, company, date, link only.
- Templates bilingual according to the user's locale.

## Common mistakes
- Using timestamps in dedupe keys (creates duplicates every run).
- Sending emails inside a request path the user waits on.
- Reporting email as working when `RESEND_API_KEY` is missing (status must be `skipped`).

## Validation checklist
- [ ] Running the pipeline twice creates no duplicates (unit test)
- [ ] Disabled preference → no email
- [ ] Cron endpoint rejects missing/wrong secret with 401
