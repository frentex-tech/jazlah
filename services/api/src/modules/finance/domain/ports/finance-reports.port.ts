import type { CodTotals } from '../cod-totals.type';
import type { RefundVatDay } from '../refund-vat-day.type';
import type { VatDay } from '../vat-day.type';
import type { VisitVatDay } from '../visit-vat-day.type';

export const FINANCE_REPORTS = Symbol('FINANCE_REPORTS');

/** What the reports read from orders, delivery and visits' earnings. Days are Riyadh `yyyy-MM-dd`, both included. */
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

  /**
   * Visit earnings per day of the moment each was earned (visits' `finance.visit-earnings`
   * entries, the platform vendor's too), each one's VAT round-half-up(gross × 15 / 115)
   * like a refund's; days without any are left out. An earning is never refunded (§4.4),
   * and an amount taken into an animal order is not an earning, so nothing here is also in
   * an order's VAT.
   */
  visitVatByDay(from: string, to: string): Promise<VisitVatDay[]>;

  /** Cash collected by couriers in those days, and the part settled. */
  cod(from: string, to: string): Promise<CodTotals>;
}
