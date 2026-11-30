"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, validationFail, type ActionResult } from "@/lib/actions";
import { forgotSchema, loginSchema, newPasswordSchema, signupSchema } from "@/lib/validation/auth";
import { formToObject } from "@/lib/validation/common";
import { LIMITS, rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { safeNextPath } from "@/lib/redirect";
import { getServerEnv, isEmailAllowed, parseAllowedEmails } from "@/lib/env";
import { audit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function loginAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationFail(parsed.error);
  const { email, password, next } = parsed.data;

  const ip = await clientIp();
  const byIp = rateLimit(`login:ip:${ip}`, LIMITS.login.limit * 2, LIMITS.login.windowMs);
  const byEmail = rateLimit(`login:email:${email}`, LIMITS.login.limit, LIMITS.login.windowMs);
  if (!byIp.allowed || !byEmail.allowed) return fail("rate_limited");

  const allowList = parseAllowedEmails(getServerEnv().ALLOWED_EMAILS);
  // Same generic error whether the email is not allowed, unknown, or the password is wrong.
  if (!isEmailAllowed(email, allowList)) return fail("invalid_credentials");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") return fail("email_not_confirmed");
    // Only a real credentials rejection is reported as such; outages/rate limits get their own message.
    if (error?.status === 429) return fail("rate_limited");
    if (error && (error.status === undefined || error.status >= 500)) {
      logger.warn("auth.login_unavailable", { status: error.status });
      return fail("unknown");
    }
    return fail("invalid_credentials");
  }

  await audit(supabase, data.user.id, "auth.login");
  redirect(safeNextPath(next));
}

/**
 * Public self-service sign-up (only when SIGNUP_ENABLED=true and Supabase allows it).
 * The account is activated through the email confirmation link. The response never
 * reveals whether an address is already registered.
 */
export async function signupAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const { SIGNUP_ENABLED, APP_URL, ALLOWED_EMAILS } = getServerEnv();
  if (!SIGNUP_ENABLED) return fail("signup_disabled");
  const parsed = signupSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationFail(parsed.error);
  const { email, password, full_name } = parsed.data;

  const ip = await clientIp();
  if (!rateLimit(`signup:ip:${ip}`, LIMITS.signup.limit, LIMITS.signup.windowMs).allowed) return fail("rate_limited");
  if (!isEmailAllowed(email, parseAllowedEmails(ALLOWED_EMAILS))) return fail("signup_disabled");

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${APP_URL}/auth/callback?next=/`, data: { full_name: full_name || null } },
  });
  if (error) {
    if (error.status === 429) return fail("rate_limited");
    if (error.code === "signup_disabled") return fail("signup_disabled");
    if (error.code === "weak_password") return fail("validation", { password: ["passwordWeak"] });
    if (error.code !== "user_already_exists") {
      logger.warn("auth.signup_failed", { status: error.status, code: error.code });
      return fail("unknown");
    }
  }
  return ok();
}

export async function requestPasswordResetAction(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = forgotSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationFail(parsed.error);
  const { email } = parsed.data;

  const ip = await clientIp();
  const byIp = rateLimit(`recovery:ip:${ip}`, LIMITS.recovery.limit * 2, LIMITS.recovery.windowMs);
  const byEmail = rateLimit(`recovery:email:${email}`, LIMITS.recovery.limit, LIMITS.recovery.windowMs);
  if (!byIp.allowed || !byEmail.allowed) return fail("rate_limited");

  const { APP_URL, ALLOWED_EMAILS } = getServerEnv();
  if (isEmailAllowed(email, parseAllowedEmails(ALLOWED_EMAILS))) {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${APP_URL}/auth/callback?next=/reset-password`,
    });
    // Never reveal whether the address exists.
    if (error) logger.warn("auth.recovery_failed", { status: error.status });
  }
  return ok();
}

export async function updatePasswordAction(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const parsed = newPasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return validationFail(parsed.error);

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return fail("link_invalid");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    logger.warn("auth.update_password_failed", { status: error.status, code: error.code });
    return fail(error.code === "weak_password" ? "weak_password" : "unknown");
  }
  await audit(supabase, userData.user.id, "auth.password_updated");
  return ok();
}

export async function logoutAction() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) await audit(supabase, data.user.id, "auth.logout");
  await supabase.auth.signOut();
  redirect("/login");
}
