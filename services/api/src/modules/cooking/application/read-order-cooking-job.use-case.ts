import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import type { OrderCookingJobs, OrderCookingRead } from '@modules/orders';
import { COOKING_STAGE_OF } from '../domain/cooking-job-board.constants';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { CookingJobPresenter } from './cooking-job-presenter';

/**
 * The orders' `ORDER_COOKING_JOBS`: an order detail's `cookingJob` (contract kitchens.md
 * §5.6). Null without a job or while the `kitchens` flag is off (`hasJob` says whether
 * there is one, whatever the flag). The customer's step
 * (§3.2), the kitchen's name (null while unassigned: all the customer learns of it), the
 * due time, and the five steps with their times (`meatPreparingAt`, `meatSentAt`,
 * `cookingAt`, `readyAt`, `pickedUpAt`); `job`, the admin's whole job, for `staff` only.
 * Reads only.
 */
@Injectable()
export class ReadOrderCookingJobUseCase implements OrderCookingJobs {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'findOfOrder'>,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'admin'>,
  ) {}

  async jobOf(
    orderId: string,
    audience: 'customer' | 'staff',
  ): Promise<OrderCookingRead> {
    const job = await this.jobs.findOfOrder(orderId);
    if (job === null) return { cookingJob: null, hasJob: false };
    if (!(await this.flags.isEnabled('kitchens'))) {
      return { cookingJob: null, hasJob: true };
    }
    const { timestamps } = job;
    const [view] = audience === 'staff' ? await this.present.admin([job]) : [];
    const cookingJob = {
      stage: COOKING_STAGE_OF[job.status],
      kitchenName: job.kitchen?.name ?? null,
      dueAt: job.dueAt,
      stages: [
        { stage: 'preparing', at: timestamps.meatPreparingAt },
        { stage: 'at_kitchen', at: timestamps.meatSentAt },
        { stage: 'cooking', at: timestamps.cookingAt },
        { stage: 'ready', at: timestamps.readyAt },
        { stage: 'on_the_way', at: timestamps.pickedUpAt },
      ],
      job: view ?? null,
    };
    return { cookingJob, hasJob: true };
  }
}
