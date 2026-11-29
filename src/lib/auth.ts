import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getServerEnv, isEmailAllowed, parseAllowedEmails } from "@/lib/env";

export interface AppUser {
  id: string;
  email: string;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("unauthorized");
    this.name = "UnauthorizedError";
  }
}

/**
 * Verified current user (JWT validated by Supabase Auth), memoised per request.
 * Returns null if not signed in or not on the allow-list.
 */
export const getUser = cache(async (): Promise<AppUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const allowList = parseAllowedEmails(getServerEnv().ALLOWED_EMAILS);
  if (!isEmailAllowed(data.user.email, allowList)) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
});

/** For pages / layouts: redirect to /login when there is no user. */
export async function requireUserOrRedirect(): Promise<AppUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** For server actions / route handlers: throw so the caller returns `unauthorized`. */
export async function requireUser(): Promise<AppUser> {
  const user = await getUser();
  if (!user) throw new UnauthorizedError();
  return user;
}
