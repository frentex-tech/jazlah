import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { CookingJobPresenter } from './cooking-job-presenter';
import type { KitchenJobListView } from './kitchen-job-list-view.type';

/** The longest board, both ends included. */
const MAX_DAYS = 7;

/**
 * The kitchen board (contract kitchens.md §5.8): the kitchen's jobs due from `from` to
 * `to` that are not cancelled, by `dueAt`, with the column counts. Defaults: today.
 * ASSUMPTION: with `from` alone `to` is `from`; a range past 7 days or backwards is
 * VALIDATION_FAILED on `to` (`maxRange`, `minRange`), as when both are sent. Reads only.
 */
@Injectable()
export class ListKitchenJobsUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'listOfKitchen'>,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'kitchen'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    kitchenId: string,
    query: Readonly<{ from?: string; to?: string }>,
  ): Promise<KitchenJobListView> {
    const from = query.from ?? RiyadhCalendar.dateOf(this.clock.now());
    const to = query.to ?? from;
    const span = RiyadhCalendar.daysBetween(from, to);
    if (span < 0 || span + 1 > MAX_DAYS) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [
          { field: 'to', constraints: [span < 0 ? 'minRange' : 'maxRange'] },
        ],
      });
    }
    const items = await this.present.kitchen(
      await this.jobs.listOfKitchen(kitchenId, from, to),
    );
    const count = (column: string) =>
      items.filter((job) => job.boardColumn === column).length;
    return {
      items,
      counts: {
        new: count('new'),
        cooking: count('cooking'),
        ready: count('ready'),
        handedOver: count('handed_over'),
      },
    };
  }
}
