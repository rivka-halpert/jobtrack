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
  const align = dir === "rtl" ? "right" : "left";
  // Gmail strips <html>/<body> attributes: direction must be set on a content wrapper.
  const html = `<!doctype html><html lang="${locale}" dir="${dir}"><body style="margin:0;padding:0">
<div dir="${dir}" lang="${locale}" style="direction:${dir};text-align:${align};font-family:Arial,sans-serif;color:#1f2937;line-height:1.6">
<h2 style="color:#4f46e5;margin:0 0 12px">${escape(t.notifications.title)}</h2>
<ul dir="${dir}" style="margin:0;padding-${align}:18px">${items
    .map((i) => `<li style="margin-bottom:8px"><a href="${escape(abs(i.link))}" style="color:#4338ca"><bdi>${escape(i.title)}</bdi></a></li>`)
    .join("")}</ul>
<p style="font-size:12px;color:#6b7280"><span dir="ltr">JobTrack</span></p>
</div></body></html>`;
  return { subject, text, html };
}
