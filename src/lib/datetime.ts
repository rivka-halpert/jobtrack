/**
 * `<input type="datetime-local">` values carry no timezone. The browser sends its
 * `Date#getTimezoneOffset()` (minutes, positive west of UTC) as `tz_offset`, and the
 * server converts the wall-clock value to an absolute instant.
 */
export function localInputToIso(local: string, tzOffsetMinutes: number | null | undefined): string {
  if (/([zZ]|[+-]\d{2}:\d{2})$/.test(local)) return new Date(local).toISOString();
  const normalized = /T\d{2}:\d{2}$/.test(local) ? `${local}:00` : local;
  const asUtc = new Date(`${normalized}Z`);
  if (Number.isNaN(asUtc.getTime())) throw new Error("invalid datetime");
  return new Date(asUtc.getTime() + (tzOffsetMinutes ?? 0) * 60_000).toISOString();
}

/** ISO instant → value for a datetime-local input, in the browser's zone (client only). */
export function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function readTzOffset(formData: FormData): number | null {
  const n = Number(formData.get("tz_offset"));
  return Number.isFinite(n) && Math.abs(n) <= 14 * 60 ? n : null;
}
