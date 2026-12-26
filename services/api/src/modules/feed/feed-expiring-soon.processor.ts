import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { NotifyExpiringFeedListingsUseCase } from './application/notify-expiring-feed-listings.use-case';

/** Sends the expiring-soon push once per listing and `expiresAt` (`expiring_notice_for` and the outbox key make a retry harmless). */
@Processor(QUEUE_NAMES.feedExpiringSoon)
export class FeedExpiringSoonProcessor extends JobProcessor {
  constructor(private readonly notify: NotifyExpiringFeedListingsUseCase) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.notify.execute();
  }
}
