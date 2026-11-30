#!/usr/bin/env node
// Sends ONE test email to verify the email configuration.
// Usage: npm run email:test -- you@example.com
// Reads RESEND_API_KEY / EMAIL_FROM from .env.local. Sends only to the address you pass.
import { Resend } from "resend";

const to = process.argv[2];
if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
  console.error("Usage: npm run email:test -- you@example.com");
  process.exit(1);
}
const key = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM || "JobTrack <onboarding@resend.dev>";
if (!key) {
  console.error("RESEND_API_KEY is not set in .env.local");
  process.exit(1);
}

const resend = new Resend(key);
const { data, error } = await resend.emails.send({
  from,
  to,
  subject: "JobTrack · מייל בדיקה",
  text: "זהו מייל בדיקה מ-JobTrack. אם קיבלת אותו, שליחת התזכורות במייל מוגדרת כראוי.",
  html: `<!doctype html><html lang="he" dir="rtl"><body style="font-family:Arial,sans-serif;direction:rtl;text-align:right;color:#1f2937">
<h2 style="color:#4f46e5;margin:0 0 12px">JobTrack</h2>
<p>זהו מייל בדיקה מ-JobTrack.</p>
<p>אם קיבלת אותו, שליחת התזכורות במייל מוגדרת כראוי ✅</p>
<p style="font-size:12px;color:#6b7280">המערכת שולחת מיילים רק אלייך — לעולם לא לגורמים אחרים.</p>
</body></html>`,
});

if (error) {
  console.error(`Send failed: ${error.name} — ${error.message}`);
  process.exit(1);
}
console.log(`Sent. Resend id: ${data?.id}`);
