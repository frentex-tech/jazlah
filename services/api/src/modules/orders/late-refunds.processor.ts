import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { RetryLateRefundsUseCase } from './application/retry-late-refunds.use-case';
import { LATE_REFUNDS } from './late-refunds.constants';

/**
 * Runs the late-refunds retry job (scheduled by LateRefundsScheduler). An entry point
 * only: `RetryLateRefundsUseCase` holds the rule and is safe to repeat.
 */
@Processor(QUEUE_NAMES.lateRefunds)
export class LateRefundsProcessor extends JobProcessor<unknown, number> {
  constructor(private readonly retry: RetryLateRefundsUseCase) {
    super();
  }

  protected handle(
    _job: Job<unknown, number>,
    signal: AbortSignal,
  ): Promise<number> {
    return this.retry.execute(LATE_REFUNDS.batchSize, signal);
  }
}
