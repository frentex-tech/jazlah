import type { Money } from '@common/money/money';
import type { VatDay } from '../domain/vat-day.type';

/** The output VAT report: every day of the range, and their totals. */
export type VatReport = Readonly<{
  rows: readonly VatDay[];
  orders: number;
  total: Money;
  vat: Money;
}>;
