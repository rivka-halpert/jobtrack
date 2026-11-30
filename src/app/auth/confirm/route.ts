import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/redirect";
import { logger } from "@/lib/logger";

const TYPES: EmailOtpType[] = ["email", "signup", "recovery", "invite", "email_change"];

/**
 * Email links (sign-up confirmation, password recovery) land here with a token_hash.
 * Unlike the PKCE code flow, this works even when the link is opened in a different
 * browser or device than the one that requested it.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"), "/");

  if (tokenHash && type && TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, origin));
    logger.warn("auth.confirm_failed", { status: error.status, code: error.code });
    // Network failure / outage: the token was not consumed, so the same link can be retried.
    if (!error.status || error.status >= 500) {
      return NextResponse.redirect(new URL("/login?error=service_unavailable", origin));
    }
  }
  const target = type === "recovery" ? "/forgot-password?error=link_invalid" : "/login?error=link_invalid";
  return NextResponse.redirect(new URL(target, origin));
}
