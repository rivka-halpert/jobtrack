import "server-only";
import { Resend } from "resend";
import nodemailer, { type Transporter } from "nodemailer";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Email provider abstraction. Only ever used to email the account OWNER (reminders). */
export interface EmailSender {
  readonly name: string;
  send(msg: EmailMessage): Promise<{ ok: boolean }>;
}

class ResendSender implements EmailSender {
  readonly name = "resend";
  private client: Resend;
  constructor(apiKey: string, private from: string) {
    this.client = new Resend(apiKey);
  }
  async send(msg: EmailMessage) {
    const { error } = await this.client.emails.send({ from: this.from, to: msg.to, subject: msg.subject, text: msg.text, html: msg.html });
    if (error) logger.warn("email.resend_failed", { name: error.name });
    return { ok: !error };
  }
}

/** Development: prints only the subject (never the recipient or body content). */
class ConsoleSender implements EmailSender {
  readonly name = "console";
  async send(msg: EmailMessage) {
    logger.info("email.console", { subject: msg.subject });
    return { ok: true };
  }
}

/** Any SMTP server — e.g. a dedicated Gmail account with an app password. */
class SmtpSender implements EmailSender {
  readonly name = "smtp";
  private transport: Transporter;
  constructor(
    cfg: { host: string; port: number; user: string; password: string },
    private from: string,
  ) {
    this.transport = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: { user: cfg.user, pass: cfg.password },
    });
  }
  async send(msg: EmailMessage) {
    try {
      await this.transport.sendMail({ from: this.from, to: msg.to, subject: msg.subject, text: msg.text, html: msg.html });
      return { ok: true };
    } catch (err) {
      // Never log credentials or the message body; only the failure category.
      logger.warn("email.smtp_failed", { code: (err as { code?: string }).code ?? "unknown" });
      return { ok: false };
    }
  }
}

/**
 * Gmail (like most SMTP providers) only sends as the authenticated address, so when
 * EMAIL_FROM still holds the Resend test sender we fall back to the SMTP account.
 */
export function smtpFromAddress(emailFrom: string, smtpUser: string): string {
  return /resend\.dev/i.test(emailFrom) ? `JobTrack <${smtpUser}>` : emailFrom;
}

export function getEmailSender(): EmailSender | null {
  const env = getServerEnv();
  if (env.EMAIL_PROVIDER === "console") return new ConsoleSender();
  if (env.EMAIL_PROVIDER === "resend" && env.RESEND_API_KEY) return new ResendSender(env.RESEND_API_KEY, env.EMAIL_FROM);
  if (env.EMAIL_PROVIDER === "smtp" && env.SMTP_USER && env.SMTP_PASSWORD) {
    return new SmtpSender(
      { host: env.SMTP_HOST, port: env.SMTP_PORT, user: env.SMTP_USER, password: env.SMTP_PASSWORD },
      smtpFromAddress(env.EMAIL_FROM, env.SMTP_USER),
    );
  }
  return null;
}

export function isEmailConfigured() {
  return getEmailSender() !== null;
}
