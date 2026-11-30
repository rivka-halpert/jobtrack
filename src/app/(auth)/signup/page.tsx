import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { getServerEnv } from "@/lib/env";
import { SignupForm } from "./signup-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.signupSubmit };
}

export default function SignupPage() {
  if (!getServerEnv().SIGNUP_ENABLED) notFound();
  return <SignupForm />;
}
