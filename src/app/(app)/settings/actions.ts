"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ok, validationFail, type ActionResult } from "@/lib/actions";
import { check, handleActionError } from "@/lib/action-utils";
import { settingsSchema } from "@/lib/validation/entities";
import { formToObject } from "@/lib/validation/common";
import { audit } from "@/lib/audit";

export async function saveSettingsAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = settingsSchema.safeParse(formToObject(formData));
    if (!parsed.success) return validationFail(parsed.error);
    const { full_name, ...settings } = parsed.data;
    const supabase = await createClient();
    check(await supabase.from("user_settings").update(settings).eq("user_id", user.id).select("user_id").single());
    check(await supabase.from("profiles").update({ full_name }).eq("id", user.id).select("id").single());
    await audit(supabase, user.id, "settings.updated", { type: "user_settings", id: user.id });
    revalidatePath("/settings");
    return ok();
  } catch (err) {
    return handleActionError("settings.save", err);
  }
}
