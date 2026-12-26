// A feed list's view in the URL query (P4U-2), pure so the unit test runs it without Next.

/** The page's cursors, repeated as `cursor=` (the first page has none). */
export const CURSOR = 'cursor';
/** The API's 400 for a page cursor it did not write (a cut or edited link): the list goes back to page 1 (P4U2-4). */
export const isBadCursor = (code: string, details: unknown) =>
  code === 'VALIDATION_FAILED' && Array.isArray(details) && details.some((d) => (d as { field?: unknown } | null)?.field === 'cursor');
export type Valid<T> = Partial<Record<keyof T, (v: string) => boolean>>;

/** The view the query holds: a missing or invalid value is its default. */
export function readQuery<T extends Record<string, string>>(params: URLSearchParams, defaults: T, valid: Valid<T> = {}): T {
  const out = { ...defaults };
  for (const k of Object.keys(defaults) as (keyof T & string)[]) {
    const v = params.get(k);
    if (v !== null && v !== '' && (valid[k]?.(v) ?? true)) out[k] = v as T[typeof k];
  }
  return out;
}

/** The query after `patch`, or null when nothing changes. Defaults stay out; a new view starts on page 1. */
export function writeQuery<T extends Record<string, string>>(search: string, defaults: T, patch: Partial<T>, cursors?: string[]): string | null {
  const p = new URLSearchParams(search);
  for (const [k, v] of Object.entries(patch) as [string, string][]) {
    if (v === defaults[k] || v === '') p.delete(k);
    else p.set(k, v);
  }
  const old = new URLSearchParams(search);
  const viewChanged = Object.keys(defaults).some((k) => (p.get(k) ?? '') !== (old.get(k) ?? ''));
  if (cursors || viewChanged) {
    p.delete(CURSOR);
    for (const c of cursors ?? []) p.append(CURSOR, c);
  }
  const next = p.toString();
  return next === old.toString() ? null : next;
}
