import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import {
  FINANCE_REPORTS,
  type FinanceReports,
} from '../domain/ports/finance-reports.port';
import type { VatReport } from './vat-report.type';

/**
 * The output VAT of orders delivered or collected in Riyadh days `from` to `to`, per day
 * (every day of the range, in order), each order's VAT as charged. A sales and VAT
 * summary only: no e-invoicing. Not paged (also the CSV export's).
 */
@Injectable()
export class GetVatReportUseCase {
  constructor(
    @Inject(FINANCE_REPORTS) private readonly reports: FinanceReports,
  ) {}

  async execute(from: CalendarDate, to: CalendarDate): Promise<VatReport> {
    const found = new Map(
      (await this.reports.vatByDay(from, to)).map((day) => [day.date, day]),
    );
    const rows = Array.from(
      { length: RiyadhCalendar.daysBetween(from, to) + 1 },
      (_, index) => {
        const date = RiyadhCalendar.addDays(from, index);
        return (
          found.get(date) ?? {
            date,
            orders: 0,
            total: Money.zero(),
            vat: Money.zero(),
          }
        );
      },
    );
    return {
      rows,
      orders: rows.reduce((sum, row) => sum + row.orders, 0),
      total: Money.sum(rows.map((row) => row.total)),
      vat: Money.sum(rows.map((row) => row.vat)),
    };
  }
}
