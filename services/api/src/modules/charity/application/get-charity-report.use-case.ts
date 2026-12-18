import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { CharityReport } from '../domain/charity-report.type';
import {
  CHARITY_REPORTS,
  type CharityReports,
} from '../domain/ports/charity-report.port';

const MAX_RANGE_DAYS = 366;

/** The admin totals from the first to the last day (Riyadh, both included); VALIDATION_FAILED on `to` when it is before `from` (`afterFrom`) or more than 366 days after it (`maxRange`). */
@Injectable()
export class GetCharityReportUseCase {
  constructor(
    @Inject(CHARITY_REPORTS) private readonly reports: CharityReports,
  ) {}

  async execute(from: string, to: string): Promise<CharityReport> {
    const days = RiyadhCalendar.daysBetween(from, to);
    if (days < 0 || days > MAX_RANGE_DAYS) {
      const details: FieldError[] = [
        { field: 'to', constraints: [days < 0 ? 'afterFrom' : 'maxRange'] },
      ];
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    }
    return this.reports.report(
      RiyadhCalendar.startOf(from),
      RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1)),
    );
  }
}
