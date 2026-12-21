import type { Money } from '@common/money/money';
import type { VatReportDay } from './vat-report-day.type';

/** The output VAT report: every day of the range, and their totals. */
export type VatReport = Readonly<{
  rows: readonly VatReportDay[];
  orders: number;
  total: Money;
  vat: Money;
  refunded: Money;
  refundedVat: Money;
  netVat: Money;
}>;
