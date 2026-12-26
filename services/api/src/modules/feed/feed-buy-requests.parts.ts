import { CONVERSATION_CONTEXT_RESOLVER } from '@common/conversation-context/conversation-context.port';
import { CustomerFeedBuyRequestsController } from './api/controllers/customer-feed-buy-requests.controller';
import { MyFeedBuyRequestsController } from './api/controllers/my-feed-buy-requests.controller';
import { PublicFeedBuyRequestsController } from './api/controllers/public-feed-buy-requests.controller';
import { BrowseFeedBuyRequestsUseCase } from './application/browse-feed-buy-requests.use-case';
import { CloseMyFeedBuyRequestUseCase } from './application/close-my-feed-buy-request.use-case';
import { CreateMyFeedBuyRequestUseCase } from './application/create-my-feed-buy-request.use-case';
import { ExpireFeedBuyRequestsUseCase } from './application/expire-feed-buy-requests.use-case';
import { FeedBuyRequestContexts } from './application/feed-buy-request-contexts';
import { FEED_BUY_REQUEST_CONTEXTS } from './application/feed-context-source.port';
import { FeedConversationContextResolver } from './application/feed-conversation-context-resolver';
import { GetFeedBuyRequestDetailUseCase } from './application/get-feed-buy-request-detail.use-case';
import { GetMyFeedBuyRequestUseCase } from './application/get-my-feed-buy-request.use-case';
import { GetPublicFeedBuyRequestUseCase } from './application/get-public-feed-buy-request.use-case';
import { ListMyFeedBuyRequestsUseCase } from './application/list-my-feed-buy-requests.use-case';
import { RecordFeedBuyRequestResponse } from './application/record-feed-buy-request-response';
import { RespondToFeedBuyRequestUseCase } from './application/respond-to-feed-buy-request.use-case';
import { UpdateMyFeedBuyRequestUseCase } from './application/update-my-feed-buy-request.use-case';
import { FEED_BUY_REQUESTS } from './domain/ports/feed-buy-request.repository.port';
import { FEED_FIRST_NAMES } from './domain/ports/feed-first-names.port';
import type { FeedModuleParts } from './feed-module-parts.type';
import { CustomerProfilesFeedFirstNames } from './infrastructure/customer-profiles-feed-first-names';
import { PrismaFeedBuyRequestRepository } from './infrastructure/prisma-feed-buy-request.repository';

/**
 * The buy requests part of the feed module (feed.md §2.3, §3.5–3.7, §4.1, §4.2, §4.5,
 * §4.6): the owner's requests and close, the public board and detail, the signed-in
 * detail, respond and the response it records, `FEED_BUY_REQUEST_CONTEXTS`, chat's `CONVERSATION_CONTEXT_RESOLVER`
 * (exported by the module) and the expiry use case the jobs part runs. CLOCK comes from
 * the sellers part.
 */
export const FEED_BUY_REQUESTS_PARTS: FeedModuleParts = {
  controllers: [
    MyFeedBuyRequestsController,
    CustomerFeedBuyRequestsController,
    PublicFeedBuyRequestsController,
  ],
  providers: [
    { provide: FEED_BUY_REQUESTS, useClass: PrismaFeedBuyRequestRepository },
    { provide: FEED_FIRST_NAMES, useClass: CustomerProfilesFeedFirstNames },
    { provide: FEED_BUY_REQUEST_CONTEXTS, useClass: FeedBuyRequestContexts },
    {
      provide: CONVERSATION_CONTEXT_RESOLVER,
      useClass: FeedConversationContextResolver,
    },
    CreateMyFeedBuyRequestUseCase,
    ListMyFeedBuyRequestsUseCase,
    GetMyFeedBuyRequestUseCase,
    UpdateMyFeedBuyRequestUseCase,
    CloseMyFeedBuyRequestUseCase,
    BrowseFeedBuyRequestsUseCase,
    GetPublicFeedBuyRequestUseCase,
    GetFeedBuyRequestDetailUseCase,
    RecordFeedBuyRequestResponse,
    RespondToFeedBuyRequestUseCase,
    ExpireFeedBuyRequestsUseCase,
  ],
};
