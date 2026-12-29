import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { FollowAnimalOrderUseCase } from './application/follow-animal-order.use-case';
import { ANIMAL_ORDER_CHANGE_SCHEMA } from './infrastructure/animal-order-change.schema';

/** Applies a schedule order's change to its animal (`FollowAnimalOrderUseCase`, idempotent, so a retry is harmless). */
@Processor(QUEUE_NAMES.visitsAnimalOrderEvents)
export class VisitsAnimalOrderEventsProcessor extends JobProcessor {
  constructor(private readonly follow: FollowAnimalOrderUseCase) {
    super();
  }

  protected async handle(job: Job<unknown>): Promise<void> {
    await this.follow.execute(ANIMAL_ORDER_CHANGE_SCHEMA.parse(job.data));
  }
}
