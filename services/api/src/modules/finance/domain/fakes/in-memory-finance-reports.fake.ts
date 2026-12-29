import { Money } from '@common/money/money';
import type { CodTotals } from '../cod-totals.type';
import type { FinanceReports } from '../ports/finance-reports.port';
import type { VisitVatDay } from '../visit-vat-day.type';
import type { RefundVatDay } from '../refund-vat-day.type';
import type { VatDay } from '../vat-day.type';

/** FinanceReports in memory (unit tests only): the days in `days`, `refundDays` and `visitDays`, the cash in `cash`. */
export class InMemoryFinanceReports implements FinanceReports {
  days: VatDay[] = [];
  refundDays: RefundVatDay[] = [];
  visitDays: VisitVatDay[] = [];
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

  visitVatByDay(from: string, to: string): Promise<VisitVatDay[]> {
    return Promise.resolve(
      this.visitDays.filter((day) => day.date >= from && day.date <= to),
    );
  }

  cod(): Promise<CodTotals> {
    return Promise.resolve(this.cash);
  }
}
