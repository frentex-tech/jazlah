import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { SendCardRefundsUseCase } from './application/send-card-refunds.use-case';
import { CARD_REFUNDS } from './card-refunds.constants';

/**
 * Runs the card-refunds job (scheduled by CardRefundsScheduler). An entry point only:
 * `SendCardRefundsUseCase` holds the rule and is safe to repeat. No payload; the result
 * is how many refunds it looked at.
 */
@Processor(QUEUE_NAMES.cardRefunds)
export class CardRefundsProcessor extends JobProcessor<unknown, number> {
  constructor(private readonly send: SendCardRefundsUseCase) {
    super();
  }

  protected handle(
    _job: Job<unknown, number>,
    signal: AbortSignal,
  ): Promise<number> {
    return this.send.execute(CARD_REFUNDS.batchSize, signal);
  }
}
