/**
 * Build a safe ILIKE pattern for PostgREST filters from free user text.
 * Removes characters that have meaning in PostgREST filter syntax (`,()"\`)
 * and escapes SQL LIKE wildcards.
 */
export function ilikePattern(q: string | null | undefined): string | null {
  if (!q) return null;
  const cleaned = q
    .replace(/[,()"\\:*]/g, " ")
    .replace(/[%_]/g, (m) => `\\${m}`)
    .trim()
    .slice(0, 100);
  return cleaned ? `%${cleaned}%` : null;
}
