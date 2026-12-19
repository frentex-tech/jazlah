import { Money } from '@common/money/money';
import type { CodTotals } from '../cod-totals.type';
import type { FinanceReports } from '../ports/finance-reports.port';
import type { VatDay } from '../vat-day.type';

/** FinanceReports in memory (unit tests only): the days in `days`, the cash in `cash`. */
export class InMemoryFinanceReports implements FinanceReports {
  days: VatDay[] = [];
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

  cod(): Promise<CodTotals> {
    return Promise.resolve(this.cash);
  }
}
