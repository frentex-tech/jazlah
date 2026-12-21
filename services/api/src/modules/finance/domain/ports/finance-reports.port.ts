import type { CodTotals } from '../cod-totals.type';
import type { RefundVatDay } from '../refund-vat-day.type';
import type { VatDay } from '../vat-day.type';

export const FINANCE_REPORTS = Symbol('FINANCE_REPORTS');

/** What the reports read from orders and delivery. Days are Riyadh `yyyy-MM-dd`, both included. */
export interface FinanceReports {
  /** Orders delivered or collected per day; days without any are left out. */
  vatByDay(from: string, to: string): Promise<VatDay[]>;

  /**
   * Refunds made per day (pending or done, not failed) of orders ever delivered or
   * collected, each refund's VAT round-half-up(amount × 15 / 115); days without any are
   * left out. ASSUMPTION: a refund counts on the day it was made, even when the order was
   * handed over later (rare: a refund before delivery is a cancellation).
   */
  refundVatByDay(from: string, to: string): Promise<RefundVatDay[]>;

  /** Cash collected by couriers in those days, and the part settled. */
  cod(from: string, to: string): Promise<CodTotals>;
}
