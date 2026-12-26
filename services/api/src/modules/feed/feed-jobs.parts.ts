import { provideWorkers } from '@infra/queue/provide-workers';
import { FEED_NOTICES } from './domain/ports/feed-notices.port';
import { FeedExpiringSoonProcessor } from './feed-expiring-soon.processor';
import { FeedExpiryProcessor } from './feed-expiry.processor';
import type { FeedModuleParts } from './feed-module-parts.type';
import { FeedScheduler } from './feed.scheduler';
import { OutboxFeedNotices } from './infrastructure/outbox-feed-notices';

/** The jobs part of the feed module: its controllers and providers (feed.module.ts). */
export const FEED_JOBS_PARTS: FeedModuleParts = {
  controllers: [],
  providers: [
    { provide: FEED_NOTICES, useClass: OutboxFeedNotices },
    ...provideWorkers(
      FeedExpiryProcessor,
      FeedExpiringSoonProcessor,
      FeedScheduler,
    ),
  ],
};
