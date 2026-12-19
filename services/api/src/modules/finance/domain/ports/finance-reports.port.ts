import type { CodTotals } from '../cod-totals.type';
import type { VatDay } from '../vat-day.type';

export const FINANCE_REPORTS = Symbol('FINANCE_REPORTS');

/** What the reports read from orders and delivery. Days are Riyadh `yyyy-MM-dd`, both included. */
export interface FinanceReports {
  /** Orders delivered or collected per day; days without any are left out. */
  vatByDay(from: string, to: string): Promise<VatDay[]>;

  /** Cash collected by couriers in those days, and the part settled. */
  cod(from: string, to: string): Promise<CodTotals>;
}
