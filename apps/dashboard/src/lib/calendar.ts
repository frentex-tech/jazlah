// Month grids on 'YYYY-MM-DD' strings, in UTC so no time zone moves a day. The week starts on Saturday, as in the
// Figma closed-days calendar (118:11181).
const ar = 'ar-SA-u-ca-gregory-nu-latn';
export const fmt = (locale: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : ar, { ...o, timeZone: 'UTC' });
export const utc = (date: string) => new Date(`${date}T00:00:00Z`);

/** The month's days ('YYYY-MM-DD'), after null cells that line the 1st up under its weekday. */
export function monthCells(month: string) {
  const first = utc(`${month}-01`);
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 1) % 7; // Saturday = 0
  return [...Array<null>(offset).fill(null), ...Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
}

export const shiftMonth = (month: string, n: number) => {
  const first = utc(`${month}-01`);
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + n, 1)).toISOString().slice(0, 7);
};

export const shiftDay = (date: string, n: number) => new Date(utc(date).getTime() + n * 86_400_000).toISOString().slice(0, 10);

/** Weekday names from Saturday; `short` where full English names collide in narrow columns. */
export const weekdays = (locale: string, width: 'long' | 'short' | 'narrow' = locale === 'en' ? 'short' : 'long') =>
  Array.from({ length: 7 }, (_, i) => fmt(locale, { weekday: width }).format(new Date(Date.UTC(2026, 0, 3 + i)))); // 3 Jan 2026 is a Saturday
/** A day with its weekday: «الجمعة، 20 نوفمبر 2026» / "Friday, 20 November 2026" (occasion and Adha days). */
export const longDay = (date: string, locale: string) => fmt(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(utc(date));
