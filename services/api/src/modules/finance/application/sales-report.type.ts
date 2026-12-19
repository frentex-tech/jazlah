import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { SalesRow } from '../domain/sales-row.type';

/** The sales report: its rows (a Riyadh day, or a store with its name) and their total. */
export type SalesReport = Readonly<{
  rows: readonly (SalesRow & Readonly<{ vendorName: LocalizedText | null }>)[];
  total: SalesRow;
}>;
