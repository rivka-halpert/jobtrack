import type { Dictionary, Locale } from "@/lib/i18n/config";

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Digest of due notifications. Contains titles and links only — never CV content or notes. */
export function reminderDigestEmail(
  items: { title: string; link: string | null }[],
  appUrl: string,
  locale: Locale,
  t: Dictionary,
) {
  const dir = locale === "he" ? "rtl" : "ltr";
  const subject = `JobTrack · ${t.notifications.title} (${items.length})`;
  const abs = (link: string | null) => `${appUrl}${link ?? "/notifications"}`;
  const text = items.map((i) => `• ${i.title}\n  ${abs(i.link)}`).join("\n\n");
  const html = `<!doctype html><html lang="${locale}" dir="${dir}"><body style="font-family:Arial,sans-serif;direction:${dir};text-align:${dir === "rtl" ? "right" : "left"};color:#1f2937">
<h2 style="color:#4f46e5;margin:0 0 12px">${escape(t.notifications.title)}</h2>
<ul style="padding-${dir === "rtl" ? "right" : "left"}:18px">${items
    .map((i) => `<li style="margin-bottom:8px"><a href="${escape(abs(i.link))}" style="color:#4338ca">${escape(i.title)}</a></li>`)
    .join("")}</ul>
<p style="font-size:12px;color:#6b7280">JobTrack</p></body></html>`;
  return { subject, text, html };
}
