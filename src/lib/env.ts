import { z } from "zod";

/**
 * Public env (safe for the browser). Only the Supabase URL + publishable/anon key.
 * Read with literal `process.env.NEXT_PUBLIC_*` so Next.js can inline them.
 */
export function getPublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY. See .env.example and README.md.",
    );
  }
  return { supabaseUrl: url, supabaseAnonKey: key };
}

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  APP_URL: z.string().url().default("http://localhost:3000"),
  ALLOWED_EMAILS: z.string().optional(),
  /** Public self-service sign-up (also must be enabled in Supabase Auth). */
  SIGNUP_ENABLED: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  /** Who may use the paid AI features. Empty = every signed-in user. */
  AI_ALLOWED_EMAILS: z.string().optional(),
  CRON_SECRET: z.string().min(16).optional(),
  AI_PROVIDER: z.enum(["anthropic", "mock", "none"]).default("anthropic"),
  AI_MODEL: z.string().min(1).default("claude-opus-5-5"),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  EMAIL_PROVIDER: z.enum(["resend", "smtp", "console", "none"]).default("resend"),
  SMTP_HOST: z.string().min(1).default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().default(465),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASSWORD: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).default("JobTrack <onboarding@resend.dev>"),
});

export type ServerEnv = z.infer<typeof serverSchema>;

/** Server-only env. Never import this from a client component. */
export function getServerEnv(): ServerEnv {
  const clean = (v: string | undefined) => (v && v.trim() !== "" ? v : undefined);
  return serverSchema.parse({
    SUPABASE_SERVICE_ROLE_KEY: clean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    // On Vercel, fall back to the production domain Vercel provides automatically.
    APP_URL:
      clean(process.env.APP_URL) ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined),
    ALLOWED_EMAILS: clean(process.env.ALLOWED_EMAILS),
    SIGNUP_ENABLED: clean(process.env.SIGNUP_ENABLED),
    AI_ALLOWED_EMAILS: clean(process.env.AI_ALLOWED_EMAILS),
    CRON_SECRET: clean(process.env.CRON_SECRET),
    AI_PROVIDER: clean(process.env.AI_PROVIDER),
    AI_MODEL: clean(process.env.AI_MODEL),
    ANTHROPIC_API_KEY: clean(process.env.ANTHROPIC_API_KEY),
    EMAIL_PROVIDER: clean(process.env.EMAIL_PROVIDER),
    SMTP_HOST: clean(process.env.SMTP_HOST),
    SMTP_PORT: clean(process.env.SMTP_PORT),
    SMTP_USER: clean(process.env.SMTP_USER),
    SMTP_PASSWORD: clean(process.env.SMTP_PASSWORD),
    RESEND_API_KEY: clean(process.env.RESEND_API_KEY),
    EMAIL_FROM: clean(process.env.EMAIL_FROM),
  });
}

export function parseAllowedEmails(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Empty allow-list means "any authenticated user" (sign-ups are disabled anyway). */
export function isEmailAllowed(email: string | null | undefined, allowList: string[]): boolean {
  if (allowList.length === 0) return true;
  if (!email) return false;
  return allowList.includes(email.toLowerCase());
}
