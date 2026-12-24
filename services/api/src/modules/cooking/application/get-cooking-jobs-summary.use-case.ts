import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { COOKING_KPI_GROUP_OF } from '../domain/cooking-job-board.constants';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { CookingJobPresenter } from './cooking-job-presenter';
import type { CookingJobsSummaryView } from './cooking-jobs-summary-view.type';
import { ListJobsWithoutKitchenUseCase } from './list-jobs-without-kitchen.use-case';

/** The longest day strip, both ends included. */
const MAX_DAYS = 31;
/** The strip's default length after `from`: today to today + 6. */
const DEFAULT_EXTRA_DAYS = 6;

/**
 * The cooking page's header (contract kitchens.md §5.7): every day from `from` to `to`
 * with its jobs that are not cancelled (0 for none), the KPI groups of `date` (§3.2) and
 * its no-kitchen banner (the earliest `assignBy` among them). Defaults: `from` and `date`
 * today, `to` = `from` + 6. ASSUMPTION: with `from` alone `to` defaults to `from` + 6;
 * a range past 31 days or backwards is VALIDATION_FAILED on `to` (`maxRange`,
 * `minRange`), as when both are sent. Reads only.
 */
@Injectable()
export class GetCookingJobsSummaryUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<
      CookingJobRepository,
      'countByDay' | 'countByStatus'
    >,
    @Inject(ListJobsWithoutKitchenUseCase)
    private readonly withoutKitchen: Pick<
      ListJobsWithoutKitchenUseCase,
      'execute'
    >,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'admin'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    query: Readonly<{ from?: string; to?: string; date?: string }>,
  ): Promise<CookingJobsSummaryView> {
    const today = RiyadhCalendar.dateOf(this.clock.now());
    const from = query.from ?? today;
    const to = query.to ?? RiyadhCalendar.addDays(from, DEFAULT_EXTRA_DAYS);
    const span = RiyadhCalendar.daysBetween(from, to);
    if (span < 0 || span + 1 > MAX_DAYS) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [
          { field: 'to', constraints: [span < 0 ? 'minRange' : 'maxRange'] },
        ],
      });
    }
    const date = query.date ?? today;
    const [byDay, byStatus, blocked] = await Promise.all([
      this.jobs.countByDay(from, to),
      this.jobs.countByStatus(date),
      this.withoutKitchen.execute([date]),
    ]);
    const kpis = {
      unassigned: 0,
      meatPreparing: 0,
      atKitchen: 0,
      readyForPickup: 0,
    };
    for (const [status, count] of byStatus) {
      const group = COOKING_KPI_GROUP_OF[status];
      if (group !== null) kpis[group] += count;
    }
    const assignBys = (await this.present.admin(blocked)).map(
      (job) => job.assignBy,
    );
    return {
      days: Array.from({ length: span + 1 }, (_, offset) => {
        const day = RiyadhCalendar.addDays(from, offset);
        return { date: day, count: byDay.get(day) ?? 0 };
      }),
      date,
      kpis,
      noKitchen: {
        count: blocked.length,
        assignBy:
          assignBys.length === 0
            ? null
            : new Date(Math.min(...assignBys.map((at) => at.getTime()))),
      },
    };
  }
}
