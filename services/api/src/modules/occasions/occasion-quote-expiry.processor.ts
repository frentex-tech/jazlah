import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { ExpireOccasionQuotesUseCase } from './application/expire-occasion-quotes.use-case';

/** Expires the occasion quotes that ran out (each by a conditional update, so a retry is harmless). */
@Processor(QUEUE_NAMES.occasionQuoteExpiry)
export class OccasionQuoteExpiryProcessor extends JobProcessor {
  constructor(private readonly expire: ExpireOccasionQuotesUseCase) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.expire.execute();
  }
}
