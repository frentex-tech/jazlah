import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import {
  FINANCE_REPORTS,
  type FinanceReports,
} from '../domain/ports/finance-reports.port';
import type { VatReport } from './vat-report.type';
import type { VatReportDay } from './vat-report-day.type';

/**
 * The output VAT of orders delivered or collected in Riyadh days `from` to `to`, per day
 * (every day of the range, in order), each order's VAT as charged, plus the visit fees,
 * lapsed credits and forfeited deposits earned those days (#1055, visits.md §4.4). A sales and VAT
 * summary only: no e-invoicing. Each day also the refunds made that day of handed-over
 * orders and the VAT they give back, and the net VAT (QA M-8). Not paged (also the CSV export's).
 */
@Injectable()
export class GetVatReportUseCase {
  constructor(
    @Inject(FINANCE_REPORTS) private readonly reports: FinanceReports,
  ) {}

  async execute(from: CalendarDate, to: CalendarDate): Promise<VatReport> {
    const [sold, refunded, earned] = await Promise.all([
      this.reports.vatByDay(from, to),
      this.reports.refundVatByDay(from, to),
      this.reports.visitVatByDay(from, to),
    ]);
    const sales = new Map(sold.map((day) => [day.date, day]));
    const visits = new Map(earned.map((day) => [day.date, day]));
    const refunds = new Map(refunded.map((day) => [day.date, day]));
    const rows = Array.from(
      { length: RiyadhCalendar.daysBetween(from, to) + 1 },
      (_, index): VatReportDay => {
        const date = RiyadhCalendar.addDays(from, index);
        const sale = sales.get(date);
        const refund = refunds.get(date);
        const visit = visits.get(date);
        const visitTotal = visit?.total ?? Money.zero();
        const visitVat = visit?.vat ?? Money.zero();
        const vat = (sale?.vat ?? Money.zero()).add(visitVat);
        const refundedVat = refund?.vat ?? Money.zero();
        return {
          date,
          orders: sale?.orders ?? 0,
          visitEarnings: visit?.earnings ?? 0,
          visitTotal,
          visitVat,
          total: (sale?.total ?? Money.zero()).add(visitTotal),
          vat,
          refunded: refund?.refunded ?? Money.zero(),
          refundedVat,
          netVat: vat.subtract(refundedVat),
        };
      },
    );
    const vat = Money.sum(rows.map((row) => row.vat));
    const refundedVat = Money.sum(rows.map((row) => row.refundedVat));
    return {
      rows,
      orders: rows.reduce((sum, row) => sum + row.orders, 0),
      visitEarnings: rows.reduce((sum, row) => sum + row.visitEarnings, 0),
      visitTotal: Money.sum(rows.map((row) => row.visitTotal)),
      visitVat: Money.sum(rows.map((row) => row.visitVat)),
      total: Money.sum(rows.map((row) => row.total)),
      vat,
      refunded: Money.sum(rows.map((row) => row.refunded)),
      refundedVat,
      netVat: vat.subtract(refundedVat),
    };
  }
}
