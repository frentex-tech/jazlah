/** Formats a date as in the frames: «12 أكتوبر 2026», Gregorian with Latin digits, Riyadh time. */
export const dayOf = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Riyadh' }).format(new Date(iso));
/** The time of day, one format across the dashboard (QA N-2): «2:00 م» / «2:00 PM», Riyadh time. */
export const timeOf = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Riyadh' }).format(new Date(iso));
/** A Riyadh wall time from the wire (`HH:mm`, 24 h) in the same format as timeOf: «16:00» → «4:00 م» / «4:00 PM». */
export const slotTime = (hhmm: string, locale: string) => timeOf(`2000-01-01T${hhmm}:00+03:00`, locale);
/** Today's date in Riyadh, `YYYY-MM-DD` (business days are Riyadh days, docs/architecture.md). */
export const riyadhToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(now);
/** `YYYY-MM-DD` plus n days (calendar arithmetic, no time zone involved). */
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** «12 أكتوبر 2026 · 2:00 م»: the day and the time of a moment, Riyadh time. */
export const at = (iso: string, locale: string) => `${dayOf(iso, locale)} · ${timeOf(iso, locale)}`;
/** «قبل 12 دقيقة» / «12 minutes ago»: how long ago, in the largest whole unit (minutes, hours, days); the one relative formatter. */
export function since(iso: string, locale: string, now = Date.now()) {
  const fmt = new Intl.RelativeTimeFormat(locale === 'en' ? 'en' : 'ar', { numeric: 'auto', style: 'long' });
  const minutes = Math.round((Date.parse(iso) - now) / 60_000);
  if (Math.abs(minutes) < 60) return fmt.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  return Math.abs(hours) < 24 ? fmt.format(hours, 'hour') : fmt.format(Math.round(hours / 24), 'day');
}
