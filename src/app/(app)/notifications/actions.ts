"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { handleActionError } from "@/lib/action-utils";

export async function markNotificationReadAction(id: string): Promise<ActionResult> {
  try {
    await requireUser();
    if (!z.uuid().safeParse(id).success) return fail("not_found");
    const supabase = await createClient();
    const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
    if (error) throw error;
    revalidatePath("/", "layout");
    return ok();
  } catch (err) {
    return handleActionError("notifications.read", err);
  }
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  try {
    await requireUser();
    const supabase = await createClient();
    const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
    if (error) throw error;
    revalidatePath("/", "layout");
    return ok();
  } catch (err) {
    return handleActionError("notifications.read_all", err);
  }
}
