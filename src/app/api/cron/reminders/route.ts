import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { generateNotificationsForUser } from "@/lib/notifications/pipeline";
import { getEmailSender } from "@/lib/email";
import { reminderDigestEmail } from "@/lib/email/templates";
import { dictionaries, resolveLocale } from "@/lib/i18n/config";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

function authorized(request: NextRequest): boolean {
  const secret = getServerEnv().CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * Scheduled job (Vercel Cron): for every user, generate due notifications
 * (deduplicated) and email pending ones to the account owner — never to anyone else.
 */
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  const env = getServerEnv();
  const sender = getEmailSender();
  const summary = { users: 0, created: 0, emailed: 0, skipped: 0, failed: 0 };

  const { data: settings, error } = await admin.from("user_settings").select("user_id, locale, email_notifications");
  if (error) {
    logger.error("cron.settings_failed", error);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }

  for (const s of settings) {
    summary.users += 1;
    try {
      summary.created += await generateNotificationsForUser(admin, s.user_id);

      const { data: pending } = await admin
        .from("notifications")
        .select("id, title, link")
        .eq("user_id", s.user_id)
        .eq("email_status", "pending")
        .order("created_at")
        .limit(50);
      if (!pending?.length) continue;
      const ids = pending.map((p) => p.id);

      if (!sender || !s.email_notifications) {
        await admin.from("notifications").update({ email_status: "skipped" }).in("id", ids);
        summary.skipped += ids.length;
        continue;
      }
      const { data: userData } = await admin.auth.admin.getUserById(s.user_id);
      const to = userData.user?.email;
      if (!to) {
        await admin.from("notifications").update({ email_status: "skipped" }).in("id", ids);
        summary.skipped += ids.length;
        continue;
      }
      const locale = resolveLocale(s.locale);
      const msg = reminderDigestEmail(pending, env.APP_URL, locale, dictionaries[locale]);
      const res = await sender.send({ to, ...msg });
      await admin
        .from("notifications")
        .update(res.ok ? { email_status: "sent", emailed_at: new Date().toISOString() } : { email_status: "failed" })
        .in("id", ids);
      if (res.ok) summary.emailed += ids.length;
      else summary.failed += ids.length;
    } catch (err) {
      summary.failed += 1;
      logger.error("cron.user_failed", err);
    }
  }

  logger.info("cron.reminders_done", summary);
  return NextResponse.json(summary);
}
