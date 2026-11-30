import "server-only";
import { Resend } from "resend";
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

export function getEmailSender(): EmailSender | null {
  const env = getServerEnv();
  if (env.EMAIL_PROVIDER === "console") return new ConsoleSender();
  if (env.EMAIL_PROVIDER === "resend" && env.RESEND_API_KEY) return new ResendSender(env.RESEND_API_KEY, env.EMAIL_FROM);
  return null;
}

export function isEmailConfigured() {
  return getEmailSender() !== null;
}
