import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2Icon, CircleDashedIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { SettingsForm } from "@/components/settings/settings-form";
import { getI18n } from "@/lib/i18n/server";
import { formatDateTime } from "@/lib/i18n/format";
import { requireUserOrRedirect } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { aiAvailableFor } from "@/lib/ai/choice";
import { isEmailConfigured } from "@/lib/email";
import { getServerEnv } from "@/lib/env";
import { modelForTier } from "@/lib/domain/ai-choice";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.settings.title };
}

export default async function SettingsPage() {
  const user = await requireUserOrRedirect();
  const { t, locale } = await getI18n();
  const s = t.settings;
  const supabase = await createClient();
  const [settings, profile, auditLog] = await Promise.all([
    supabase.from("user_settings").select("*").eq("user_id", user.id).single(),
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
    supabase.from("audit_logs").select("id, action, entity, created_at").order("created_at", { ascending: false }).limit(15),
  ]);
  if (settings.error) throw settings.error;

  const integration = (label: string, on: boolean, detail?: string) => (
    <li className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
      <span>
        {label}
        {detail ? <span className="ms-2 text-xs text-muted-foreground" dir="ltr">{detail}</span> : null}
      </span>
      <span className={on ? "inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300" : "inline-flex items-center gap-1 text-muted-foreground"}>
        {on ? <CheckCircle2Icon className="size-4" aria-hidden /> : <CircleDashedIcon className="size-4" aria-hidden />}
        {on ? s.configured : s.notConfigured}
      </span>
    </li>
  );

  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <PageHeader title={s.title} description={s.subtitle} />
      <Card>
        <CardHeader>
          <CardTitle>{s.preferences}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-2 text-sm">
          <span>{s.locale}</span>
          <LocaleSwitcher />
        </CardContent>
      </Card>
      <SettingsForm values={{ ...settings.data, full_name: profile.data?.full_name ?? null }} aiConfigured={aiAvailableFor(user.email)} />
      <Card>
        <CardHeader>
          <CardTitle>{s.integrations}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          <ul className="grid gap-2">
            {integration(s.aiStatus, aiAvailableFor(user.email), modelForTier(settings.data.ai_model_tier, getServerEnv().AI_MODEL))}
            {integration(s.emailStatus, isEmailConfigured())}
          </ul>
          <p className="text-xs text-muted-foreground">{s.integrationsHint}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{s.security}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <Link href="/reset-password" className="text-primary hover:underline">
            {s.changePassword}
          </Link>
          <div>
            <p className="mb-2 font-medium">{s.auditLog}</p>
            {auditLog.data?.length ? (
              <ul className="grid gap-1 text-xs text-muted-foreground">
                {auditLog.data.map((a) => (
                  <li key={a.id} className="flex justify-between gap-2">
                    <code dir="ltr">{a.action}</code>
                    <span>{formatDateTime(a.created_at, locale)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">{s.auditEmpty}</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
