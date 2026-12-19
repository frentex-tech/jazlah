import { RiyadhCalendar } from '@common/time/riyadh-calendar';

/** Byte order mark: Excel reads the file as UTF-8 (Arabic) only with it (#114). */
const BOM = '\uFEFF';

/** Characters that make a spreadsheet read a cell as a formula (CSV injection). */
const FORMULA_START = /^[=+\-@\t\r]/u;

/** A plain number, a negative amount included: safe, and must stay a number. */
const NUMBER = /^-?\d+$/u;

/** Characters that need the cell quoted (RFC 4180). */
const NEEDS_QUOTES = /[",\r\n]|^\s|\s$/u;

/**
 * A CSV file for the dashboard's exports: a BOM, the header row, one row each, CRLF line
 * ends. A cell a spreadsheet would run as a formula (a name starting with `=`, a phone
 * with `+`) is prefixed with `'` so it shows as text; a plain number (`-7680`) is not.
 */
export function toCsv(
  header: readonly string[],
  rows: readonly (readonly string[])[],
): string {
  return (
    BOM +
    [header, ...rows].map((row) => row.map(toCell).join(',')).join('\r\n') +
    '\r\n'
  );
}

/** An instant as a Riyadh time, `yyyy-MM-dd HH:mm`, for a CSV cell. */
export function riyadhTime(instant: Date): string {
  const minute = RiyadhCalendar.minuteOfDay(instant);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${RiyadhCalendar.dateOf(instant)} ${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}

function toCell(value: string): string {
  const safe =
    FORMULA_START.test(value) && !NUMBER.test(value) ? `'${value}` : value;
  return NEEDS_QUOTES.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
