import { riyadhTime, toCsv } from '@common/text/to-csv';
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
  return toCsv(HEADER, rows);
}
