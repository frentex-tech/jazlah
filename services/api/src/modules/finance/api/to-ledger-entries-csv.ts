import type { CsvLanguage } from '@common/text/csv-language.type';
import { riyadhTime, sarText, toCsv } from '@common/text/to-csv';
import type { LedgerEntryResponseDto } from './dto/ledger-entry-response.dto';
import { FINANCE_CSV_LABELS } from './finance-csv-labels';

/** A store's ledger entries as its earnings CSV export: `lang` words (QA U-16), SAR amounts, Riyadh times. */
export function toLedgerEntriesCsv(
  entries: readonly LedgerEntryResponseDto[],
  lang: CsvLanguage = 'ar',
): string {
  const labels = FINANCE_CSV_LABELS[lang];
  return toCsv(
    labels.ledgerHeader,
    entries.map((entry) => [
      riyadhTime(entry.createdAt),
      labels.kind[entry.kind],
      entry.orderNumber ?? '',
      entry.reference ?? '',
      sarText(entry.salesHalalas),
      sarText(entry.commissionHalalas),
      sarText(entry.netHalalas),
      sarText(entry.balanceAfterHalalas),
      entry.settled ? labels.yes : labels.no,
    ]),
  );
}
