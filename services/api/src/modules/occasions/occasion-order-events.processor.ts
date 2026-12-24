import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { FollowOccasionOrderUseCase } from './application/follow-occasion-order.use-case';
import { OCCASION_ORDER_CHANGE_SCHEMA } from './infrastructure/occasion-order-change.schema';

/** Applies an occasion order's change to its request (`FollowOccasionOrderUseCase`, idempotent, so a retry is harmless). */
@Processor(QUEUE_NAMES.occasionOrderEvents)
export class OccasionOrderEventsProcessor extends JobProcessor {
  constructor(private readonly follow: FollowOccasionOrderUseCase) {
    super();
  }

  protected async handle(job: Job<unknown>): Promise<void> {
    await this.follow.execute(OCCASION_ORDER_CHANGE_SCHEMA.parse(job.data));
  }
}
