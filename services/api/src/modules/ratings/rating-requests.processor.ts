import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { RatingRequestsService } from './rating-requests.service';

/** Sends the rating requests that are due (`RATING_REQUESTS.job`). */
@Processor(QUEUE_NAMES.ratingRequests)
export class RatingRequestsProcessor extends JobProcessor {
  constructor(private readonly requests: RatingRequestsService) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.requests.sendDue();
  }
}
