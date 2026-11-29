"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, {
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
  const user = await getUser();
  if (user) {
    const supabase = await createClient();
    await supabase.from("user_settings").update({ locale }).eq("user_id", user.id);
  }
  revalidatePath("/", "layout");
}
