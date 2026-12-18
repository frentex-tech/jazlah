import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import {
  CHARITY_REPORTS,
  type CharityReports,
} from '../domain/ports/charity-report.port';
import type { CharityStats } from './charity-stats.type';

/** The current Riyadh month so far: shares paid, batches executed and the families they served. */
@Injectable()
export class GetCharityStatsUseCase {
  constructor(
    @Inject(CHARITY_REPORTS) private readonly reports: CharityReports,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<CharityStats> {
    const month = RiyadhCalendar.dateOf(this.clock.now()).slice(0, 7);
    const [year, monthNumber] = month.split('-').map(Number) as [
      number,
      number,
    ];
    const next =
      monthNumber === 12
        ? `${year + 1}-01-01`
        : `${year}-${String(monthNumber + 1).padStart(2, '0')}-01`;
    const report = await this.reports.report(
      RiyadhCalendar.startOf(`${month}-01`),
      RiyadhCalendar.startOf(next),
    );
    return { month, report };
  }
}
