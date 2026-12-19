import { Inject, Injectable } from '@nestjs/common';
import type { CalendarDate } from '@common/time/calendar-date.type';
import type { CodTotals } from '../domain/cod-totals.type';
import {
  FINANCE_REPORTS,
  type FinanceReports,
} from '../domain/ports/finance-reports.port';

/** Cash collected by couriers in Riyadh days `from` to `to`, and the part the delivery company has settled. */
@Injectable()
export class GetCodReportUseCase {
  constructor(
    @Inject(FINANCE_REPORTS) private readonly reports: FinanceReports,
  ) {}

  execute(from: CalendarDate, to: CalendarDate): Promise<CodTotals> {
    return this.reports.cod(from, to);
  }
}
