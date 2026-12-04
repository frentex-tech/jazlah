/** Riyadh uses UTC+03:00 year-round. The picker returns a wall-clock time without a zone. */
export function slaughterInstant(local: string, now = Date.now()): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return;
  const iso = `${local}:00+03:00`;
  const time = Date.parse(iso);
  if (!Number.isFinite(time) || time > now) return;
  if (new Date(time + 3 * 60 * 60 * 1000).toISOString().slice(0, 16) !== local) return;
  return iso;
}
