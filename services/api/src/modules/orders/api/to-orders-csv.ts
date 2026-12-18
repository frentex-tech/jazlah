import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { OrderSummary } from '../domain/order-summary.type';

const HEADER = [
  'number',
  'placedAt',
  'status',
  'vendor',
  'customerName',
  'customerPhone',
  'orderType',
  'fulfilment',
  'fulfilmentDate',
  'paymentMethod',
  'items',
  'totalHalalas',
];

/** Byte order mark: Excel reads the file as UTF-8 (Arabic) only with it (#114). */
const BOM = '\uFEFF';

/** Characters that make a spreadsheet read a cell as a formula (CSV injection). */
const FORMULA_START = /^[=+\-@\t\r]/u;

/** Characters that need the cell quoted (RFC 4180). */
const NEEDS_QUOTES = /[",\r\n]|^\s|\s$/u;

/**
 * The orders as the admin's CSV export (ADM-DSH-2): a BOM, a header row, one row per
 * order, CRLF line ends. Amounts in halalas, times in Riyadh (`yyyy-MM-dd HH:mm`), the
 * store's Arabic name. A cell a spreadsheet would run as a formula (a name starting with
 * `=`, a phone with `+`) is prefixed with `'` so it shows as text.
 */
export function toOrdersCsv(orders: readonly OrderSummary[]): string {
  const rows = orders.map((order) => [
    order.number,
    riyadhTime(order.createdAt),
    order.status,
    order.vendor.name.ar,
    order.customer.name,
    order.customer.phone,
    order.orderType,
    order.fulfilment,
    order.fulfilmentDate,
    order.paymentMethod,
    String(order.itemCount),
    String(order.total.halalas),
  ]);
  return (
    BOM +
    [HEADER, ...rows].map((row) => row.map(toCell).join(',')).join('\r\n') +
    '\r\n'
  );
}

function toCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return NEEDS_QUOTES.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function riyadhTime(instant: Date): string {
  const minute = RiyadhCalendar.minuteOfDay(instant);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${RiyadhCalendar.dateOf(instant)} ${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}
