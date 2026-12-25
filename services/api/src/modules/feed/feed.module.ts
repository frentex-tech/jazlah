import { CONVERSATION_CONTEXT_RESOLVER } from '@common/conversation-context/conversation-context.port';
import { Global, Module } from '@nestjs/common';
import { AuditModule } from '@infra/audit/audit.module';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { CoverageModule } from '@modules/coverage';
import { CustomersModule } from '@modules/customers';
import { MediaModule } from '@modules/media';
import { SettingsModule } from '@modules/settings';
import { UsersModule } from '@modules/users';
import { FeedEligibility } from './application/feed-eligibility';
import { FEED_BUY_REQUESTS_PARTS } from './feed-buy-requests.parts';
import { FEED_JOBS_PARTS } from './feed-jobs.parts';
import { FEED_LISTINGS_PARTS } from './feed-listings.parts';
import {
  FEED_MODERATION_PARTS,
  FEED_MODERATION_SERVICES,
} from './feed-moderation.parts';
import { FEED_SELLERS_PARTS } from './feed-sellers.parts';

const PARTS = [
  FEED_SELLERS_PARTS,
  FEED_LISTINGS_PARTS,
  FEED_BUY_REQUESTS_PARTS,
  FEED_JOBS_PARTS,
  FEED_MODERATION_PARTS,
];

/**
 * The feed marketplace (FED-API-1, contract `docs/contracts/v11-part4/feed.md`): seller
 * applications, feed types, listings, buy requests and their public browse, behind the
 * `feed` flag (the admin types and settings are not). No payments: deals close in chat
 * and off the platform. Global so chat reaches `CONVERSATION_CONTEXT_RESOLVER` (feed
 * provides it) without importing this module; it also exports the three services
 * moderation (#150) wraps (`feed-moderation.parts.ts`). Each area's controllers and providers are
 * in its `feed-<area>.parts.ts`.
 */
@Global()
@Module({
  imports: [
    AuditModule,
    SettingsModule,
    UsersModule,
    CustomersModule,
    CoverageModule,
    MediaModule,
    QueueRegistrationModule.register({ name: QUEUE_NAMES.feedExpiry }),
    QueueRegistrationModule.register({ name: QUEUE_NAMES.feedExpiringSoon }),
  ],
  controllers: PARTS.flatMap((part) => part.controllers),
  providers: [FeedEligibility, ...PARTS.flatMap((part) => part.providers)],
  exports: [CONVERSATION_CONTEXT_RESOLVER, ...FEED_MODERATION_SERVICES],
})
export class FeedModule {}
