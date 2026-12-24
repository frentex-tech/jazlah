import { toLocalSaudiPhoneNumber } from '@common/phone/to-local-saudi-phone-number';
import type { CsvLanguage } from '@common/text/csv-language.type';
import { riyadhTime, toCsv } from '@common/text/to-csv';
import type { ExportedOrder } from '../domain/exported-order.type';
import { ORDERS_CSV_LABELS } from './orders-csv-labels';

/**
 * The orders as the admin's CSV export (ADM-DSH-2): a BOM, a header row, one row per
 * order, CRLF line ends. Headers, statuses, methods and the store's name in `lang` (QA
 * U-16), amounts in SAR with 2 decimals, times in Riyadh (`yyyy-MM-dd HH:mm`). The money
 * reconciles (QA M-13, R-M-1): total = subtotal + delivery − coupon − points; wallet and
 * card/cash are what actually paid (`orderPaidParts`: a COD order's cash once delivered or
 * collected), and refunded includes the wallet part given back on a reject or return, so
 * wallet + card/cash − refunded is what the order kept. The phone is local (`05…`, QA
 * P-9); any other cell a spreadsheet would run as a formula (a name starting with `=`) is
 * prefixed with `'`.
 */
export function toOrdersCsv(
  orders: readonly ExportedOrder[],
  lang: CsvLanguage = 'ar',
): string {
  const labels = ORDERS_CSV_LABELS[lang];
  const rows = orders.map((order) => [
    order.number,
    riyadhTime(order.createdAt),
    labels.status[order.status],
    order.vendor.name[lang],
    order.customer.name,
    toLocalSaudiPhoneNumber(order.customer.phone),
    labels.orderType[order.orderType],
    labels.fulfilment[order.fulfilment],
    order.fulfilmentDate,
    labels.paymentMethod[order.paymentMethod],
    String(order.itemCount),
    ...[
      order.subtotal,
      order.deliveryFee,
      order.discount,
      order.pointsDiscount,
      order.total,
      order.vat,
      order.walletPaid,
      order.cardOrCashPaid,
      order.refunded,
    ].map((amount) => amount.toSignedSarText()),
  ]);
  return toCsv(labels.header, rows);
}
