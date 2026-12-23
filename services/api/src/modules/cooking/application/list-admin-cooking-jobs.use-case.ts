import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { CookingJobStatus } from '../domain/cooking-job-status.type';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import type { AdminCookingJobView } from './admin-cooking-job-view.type';
import { CookingJobPresenter } from './cooking-job-presenter';

/** One Riyadh day's cooking jobs for admins (contract kitchens.md §5.7), by `dueAt` then id; `date` left out: today. Reads only. */
@Injectable()
export class ListAdminCookingJobsUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'listOfDay'>,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'admin'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    filter: Readonly<{
      date?: string;
      status?: CookingJobStatus;
      kitchenId?: string;
    }>,
    page: PageRequest,
  ): Promise<Page<AdminCookingJobView>> {
    const found = await this.jobs.listOfDay(
      {
        date: filter.date ?? RiyadhCalendar.dateOf(this.clock.now()),
        status: filter.status,
        kitchenId: filter.kitchenId,
      },
      page,
    );
    return {
      items: await this.present.admin(found.items),
      nextCursor: found.nextCursor,
    };
  }
}
