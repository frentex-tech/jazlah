import { riyadhTime, toCsv } from '@common/text/to-csv';
import type { PayoutResponseDto } from './dto/payout-response.dto';

const HEADER = [
  'number',
  'vendor',
  'vendorId',
  'periodStart',
  'periodEnd',
  'scheduledFor',
  'amountHalalas',
  'status',
  'ibanLast4',
  'transferRef',
  'paidAt',
  'paidBy',
];

/** Payouts as the admin's finance CSV export: the store's Arabic name, Riyadh times. */
export function toPayoutsCsv(payouts: readonly PayoutResponseDto[]): string {
  return toCsv(
    HEADER,
    payouts.map((payout) => [
      payout.number,
      payout.vendorName.ar,
      payout.vendorId,
      payout.periodStart,
      payout.periodEnd,
      payout.scheduledFor,
      String(payout.amountHalalas),
      payout.status,
      payout.ibanLast4 ?? '',
      payout.transferRef ?? '',
      payout.paidAt ? riyadhTime(payout.paidAt) : '',
      payout.paidBy?.name ?? '',
    ]),
  );
}
