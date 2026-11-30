import type { Metadata } from "next";
import { getI18n } from "@/lib/i18n/server";
import { LoginForm } from "./login-form";
import { getServerEnv } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.loginSubmit };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const notAllowed = sp.error === "not_allowed";
  const linkInvalid = sp.error === "link_invalid";
  const serviceUnavailable = sp.error === "service_unavailable";
  return <LoginForm next={next} notAllowed={notAllowed} linkInvalid={linkInvalid}
      serviceUnavailable={serviceUnavailable} signupEnabled={getServerEnv().SIGNUP_ENABLED} />;
}
