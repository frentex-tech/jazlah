import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { RecheckCancelledPaymentsUseCase } from './application/recheck-cancelled-payments.use-case';
import { CANCELLED_PAYMENT_RECHECK } from './cancelled-payment-recheck.constants';

/**
 * Runs the cancelled-payment re-check job (scheduled by CancelledPaymentRecheckScheduler).
 * An entry point only: `RecheckCancelledPaymentsUseCase` holds the rule and is safe to repeat.
 */
@Processor(QUEUE_NAMES.cancelledPaymentRecheck)
export class CancelledPaymentRecheckProcessor extends JobProcessor<
  unknown,
  number
> {
  constructor(private readonly recheck: RecheckCancelledPaymentsUseCase) {
    super();
  }

  protected handle(
    _job: Job<unknown, number>,
    signal: AbortSignal,
  ): Promise<number> {
    return this.recheck.execute(CANCELLED_PAYMENT_RECHECK.batchSize, signal);
  }
}
