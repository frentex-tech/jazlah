import { Money } from '@common/money/money';
import type { CodTotals } from '../cod-totals.type';
import type { FinanceReports } from '../ports/finance-reports.port';
import type { RefundVatDay } from '../refund-vat-day.type';
import type { VatDay } from '../vat-day.type';

/** FinanceReports in memory (unit tests only): the days in `days` and `refundDays`, the cash in `cash`. */
export class InMemoryFinanceReports implements FinanceReports {
  days: VatDay[] = [];
  refundDays: RefundVatDay[] = [];
  cash: CodTotals = {
    shipments: 0,
    collected: Money.zero(),
    settled: Money.zero(),
  };

  vatByDay(from: string, to: string): Promise<VatDay[]> {
    return Promise.resolve(
      this.days.filter((day) => day.date >= from && day.date <= to),
    );
  }

  refundVatByDay(from: string, to: string): Promise<RefundVatDay[]> {
    return Promise.resolve(
      this.refundDays.filter((day) => day.date >= from && day.date <= to),
    );
  }

  cod(): Promise<CodTotals> {
    return Promise.resolve(this.cash);
  }
}
