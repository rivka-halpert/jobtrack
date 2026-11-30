#!/usr/bin/env node
// Sends ONE test email to verify the email configuration (EMAIL_PROVIDER = resend | smtp).
// Usage: npm run email:test -- you@example.com
// Reads settings from .env.local. Sends only to the address you pass.
import { Resend } from "resend";
import nodemailer from "nodemailer";

const to = process.argv[2];
if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
  console.error("Usage: npm run email:test -- you@example.com");
  process.exit(1);
}

const provider = process.env.EMAIL_PROVIDER || "resend";
const emailFrom = process.env.EMAIL_FROM || "JobTrack <onboarding@resend.dev>";
const subject = "JobTrack · מייל בדיקה";
const text = "זהו מייל בדיקה מ-JobTrack. אם קיבלת אותו, שליחת התזכורות במייל מוגדרת כראוי.";
const html = `<!doctype html><html lang="he" dir="rtl"><body style="font-family:Arial,sans-serif;direction:rtl;text-align:right;color:#1f2937">
<h2 style="color:#4f46e5;margin:0 0 12px">JobTrack</h2>
<p>זהו מייל בדיקה מ-JobTrack (${provider}).</p>
<p>אם קיבלת אותו, שליחת התזכורות במייל מוגדרת כראוי ✅</p>
</body></html>`;

if (provider === "smtp") {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  if (!user || !pass) {
    console.error("SMTP_USER / SMTP_PASSWORD are not set in .env.local");
    process.exit(1);
  }
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  const from = /resend\.dev/i.test(emailFrom) ? `JobTrack <${user}>` : emailFrom;
  try {
    const info = await transport.sendMail({ from, to, subject, text, html });
    console.log(`Sent via SMTP. Message id: ${info.messageId}`);
  } catch (err) {
    // e.g. EAUTH = wrong app password / 2-step verification not enabled
    console.error(`Send failed: ${err.code ?? "error"} — ${String(err.response ?? err.message).slice(0, 200)}`);
    process.exit(1);
  }
} else if (provider === "resend") {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("RESEND_API_KEY is not set in .env.local");
    process.exit(1);
  }
  const { data, error } = await new Resend(key).emails.send({ from: emailFrom, to, subject, text, html });
  if (error) {
    console.error(`Send failed: ${error.name} — ${error.message}`);
    process.exit(1);
  }
  console.log(`Sent via Resend. Id: ${data?.id}`);
} else {
  console.error(`EMAIL_PROVIDER=${provider} does not send real email. Use "resend" or "smtp".`);
  process.exit(1);
}
