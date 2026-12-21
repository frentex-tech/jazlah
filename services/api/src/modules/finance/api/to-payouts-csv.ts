import type { CsvLanguage } from '@common/text/csv-language.type';
import { riyadhTime, sarText, toCsv } from '@common/text/to-csv';
import type { PayoutResponseDto } from './dto/payout-response.dto';
import { FINANCE_CSV_LABELS } from './finance-csv-labels';

/** Payouts as the admin's finance CSV export: `lang` words and store names (QA U-16), SAR amounts, Riyadh times. */
export function toPayoutsCsv(
  payouts: readonly PayoutResponseDto[],
  lang: CsvLanguage = 'ar',
): string {
  const labels = FINANCE_CSV_LABELS[lang];
  return toCsv(
    labels.payoutsHeader,
    payouts.map((payout) => [
      payout.number,
      payout.vendorName[lang],
      payout.vendorId,
      payout.periodStart,
      payout.periodEnd,
      payout.scheduledFor,
      sarText(payout.amountHalalas),
      labels.payoutStatus[payout.status],
      payout.ibanLast4 ?? '',
      payout.transferRef ?? '',
      payout.paidAt ? riyadhTime(payout.paidAt) : '',
      payout.paidBy?.name ?? '',
    ]),
  );
}
