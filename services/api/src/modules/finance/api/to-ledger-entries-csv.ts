import { riyadhTime, toCsv } from '@common/text/to-csv';
import type { LedgerEntryResponseDto } from './dto/ledger-entry-response.dto';

const HEADER = [
  'createdAt',
  'kind',
  'orderNumber',
  'reference',
  'salesHalalas',
  'commissionHalalas',
  'netHalalas',
  'balanceAfterHalalas',
  'settled',
];

/** A store's ledger entries as its earnings CSV export, in Riyadh times. */
export function toLedgerEntriesCsv(
  entries: readonly LedgerEntryResponseDto[],
): string {
  return toCsv(
    HEADER,
    entries.map((entry) => [
      riyadhTime(entry.createdAt),
      entry.kind,
      entry.orderNumber ?? '',
      entry.reference ?? '',
      String(entry.salesHalalas),
      String(entry.commissionHalalas),
      String(entry.netHalalas),
      String(entry.balanceAfterHalalas),
      String(entry.settled),
    ]),
  );
}
