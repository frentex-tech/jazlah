/** Riyadh uses UTC+03:00 year-round. The picker returns a wall-clock time without a zone. */
export function validateSlaughterTime(local: string, now = Date.now()) {
  const [date, clock] = local.split('T');
  if (!date || !clock) return { error: 'slaughter.required' } as const;
  const invalid = { error: 'slaughter.invalid' } as const;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return invalid;
  const iso = `${local}:00+03:00`;
  const time = Date.parse(iso);
  if (!Number.isFinite(time) || time > now) return invalid;
  if (new Date(time + 3 * 60 * 60 * 1000).toISOString().slice(0, 16) !== local) return invalid;
  return { slaughteredAt: iso } as const;
}
