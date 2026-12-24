import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { CookingJobPresenter } from './cooking-job-presenter';
import type { KitchenJobView } from './kitchen-job-view.type';

/** «المنتهية» covers today and the 29 Riyadh days before it. */
const FINISHED_DAYS = 30;

/** The kitchen's «المنتهية» (contract kitchens.md §5.8): its picked-up and cancelled jobs of the last 30 Riyadh days, newest first. Reads only. */
@Injectable()
export class ListFinishedKitchenJobsUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'listFinished'>,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'kitchen'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    kitchenId: string,
    page: PageRequest,
  ): Promise<Page<KitchenJobView>> {
    const since = RiyadhCalendar.startOf(
      RiyadhCalendar.addDays(
        RiyadhCalendar.dateOf(this.clock.now()),
        1 - FINISHED_DAYS,
      ),
    );
    const found = await this.jobs.listFinished(kitchenId, since, page);
    return {
      items: await this.present.kitchen(found.items),
      nextCursor: found.nextCursor,
    };
  }
}
