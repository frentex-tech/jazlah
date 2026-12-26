import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { CustomersModule } from '@modules/customers';
import { SettingsModule } from '@modules/settings';
import { StaffModule } from '@modules/staff';
import { UsersModule } from '@modules/users';
import { AdminFeedBansController } from './api/controllers/admin-feed-bans.controller';
import { AdminFeedPostsController } from './api/controllers/admin-feed-posts.controller';
import { AdminFeedReportsController } from './api/controllers/admin-feed-reports.controller';
import { AdminSellerApplicationsController } from './api/controllers/admin-seller-applications.controller';
import { CustomerReportsController } from './api/controllers/customer.controller';
import { ActOnFeedReportUseCase } from './application/act-on-feed-report.use-case';
import { ApproveSellerApplicationUseCase } from './application/approve-seller-application.use-case';
import { BanFeedUserUseCase } from './application/ban-feed-user.use-case';
import { CountAdminFeedBuyRequestsUseCase } from './application/count-admin-feed-buy-requests.use-case';
import { CountAdminFeedListingsUseCase } from './application/count-admin-feed-listings.use-case';
import { CountFeedReportsUseCase } from './application/count-feed-reports.use-case';
import { CountSellerApplicationsUseCase } from './application/count-seller-applications.use-case';
import { CreateFeedReportUseCase } from './application/create-feed-report.use-case';
import { GetAdminFeedBuyRequestUseCase } from './application/get-admin-feed-buy-request.use-case';
import { GetAdminFeedListingUseCase } from './application/get-admin-feed-listing.use-case';
import { GetFeedBanUseCase } from './application/get-feed-ban.use-case';
import { GetFeedReportUseCase } from './application/get-feed-report.use-case';
import { GetSellerApplicationUseCase } from './application/get-seller-application.use-case';
import { ListAdminFeedBuyRequestsUseCase } from './application/list-admin-feed-buy-requests.use-case';
import { ListAdminFeedListingsUseCase } from './application/list-admin-feed-listings.use-case';
import { ListBannedFeedUsersUseCase } from './application/list-banned-feed-users.use-case';
import { ListFeedReportsUseCase } from './application/list-feed-reports.use-case';
import { ListSellerApplicationsUseCase } from './application/list-seller-applications.use-case';
import { ReadFeedReportTranscriptUseCase } from './application/read-feed-report-transcript.use-case';
import { RejectSellerApplicationUseCase } from './application/reject-seller-application.use-case';
import { RemoveFeedPostUseCase } from './application/remove-feed-post.use-case';
import { RestoreFeedPostUseCase } from './application/restore-feed-post.use-case';
import { UnbanFeedUserUseCase } from './application/unban-feed-user.use-case';
import { CHAT_CONVERSATIONS } from './domain/ports/chat-conversations.port';
import { FEED_BANS } from './domain/ports/feed-bans.port';
import { FEED_POST_ADMIN_QUERIES } from './domain/ports/feed-post-admin-queries.port';
import { FEED_POSTS } from './domain/ports/feed-posts.port';
import { FEED_SELLER_APPLICATIONS } from './domain/ports/feed-seller-applications.port';
import { FEED_REPORTS } from './domain/ports/feed-report.repository.port';
import { MODERATION_ACTION_LOG } from './domain/ports/moderation-action-log.port';
import { MODERATION_NOTICES } from './domain/ports/moderation-notices.port';
import { OutboxModerationNotices } from './infrastructure/outbox-moderation-notices';
import { PrismaFeedReportRepository } from './infrastructure/prisma-feed-report.repository';
import { PrismaModerationActionLog } from './infrastructure/prisma-moderation-action-log.repository';
import { ProfilesAndStaffModerationNames } from './infrastructure/profiles-and-staff-moderation-names';
import { ChatUseCasesConversations } from './infrastructure/chat-use-cases-conversations';
import { FeedExportPostAdminQueries } from './infrastructure/feed-export-post-admin-queries';
import { FeedExportFeedPosts } from './infrastructure/feed-export-feed-posts';
import { FeedExportSellerApplications } from './infrastructure/feed-export-seller-applications';
import { UsersFeedBans } from './infrastructure/users-feed-bans';

/**
 * Feed moderation (#150, contract `docs/contracts/v11-part4/moderation.md`): customer
 * reports, feed bans and the admin desk over seller applications, listings, buy requests,
 * reports and the audited chat transcript. Four layers; behind the `feed` flag (`chat` for
 * conversation reports and the transcript), admin area `feed`. Notices go through the
 * notifications outbox. Feed and chat are reached through their exported services.
 */
@Module({
  imports: [
    AuditModule,
    SettingsModule,
    UsersModule,
    CustomersModule,
    StaffModule,
  ],
  controllers: [
    CustomerReportsController,
    AdminSellerApplicationsController,
    AdminFeedPostsController,
    AdminFeedReportsController,
    AdminFeedBansController,
  ],
  providers: [
    CreateFeedReportUseCase,
    ListSellerApplicationsUseCase,
    GetSellerApplicationUseCase,
    ApproveSellerApplicationUseCase,
    RejectSellerApplicationUseCase,
    CountSellerApplicationsUseCase,
    ListAdminFeedListingsUseCase,
    CountAdminFeedListingsUseCase,
    GetAdminFeedListingUseCase,
    ListAdminFeedBuyRequestsUseCase,
    CountAdminFeedBuyRequestsUseCase,
    GetAdminFeedBuyRequestUseCase,
    RemoveFeedPostUseCase,
    RestoreFeedPostUseCase,
    ListFeedReportsUseCase,
    CountFeedReportsUseCase,
    GetFeedReportUseCase,
    ActOnFeedReportUseCase,
    ReadFeedReportTranscriptUseCase,
    GetFeedBanUseCase,
    ListBannedFeedUsersUseCase,
    BanFeedUserUseCase,
    UnbanFeedUserUseCase,
    ProfilesAndStaffModerationNames,
    { provide: FEED_REPORTS, useClass: PrismaFeedReportRepository },
    { provide: MODERATION_ACTION_LOG, useClass: PrismaModerationActionLog },
    { provide: FEED_BANS, useClass: UsersFeedBans },
    { provide: MODERATION_NOTICES, useClass: OutboxModerationNotices },
    { provide: CHAT_CONVERSATIONS, useClass: ChatUseCasesConversations },
    { provide: FEED_POSTS, useClass: FeedExportFeedPosts },
    { provide: FEED_POST_ADMIN_QUERIES, useClass: FeedExportPostAdminQueries },
    {
      provide: FEED_SELLER_APPLICATIONS,
      useClass: FeedExportSellerApplications,
    },
    { provide: CLOCK, useClass: SystemClock },
  ],
})
export class ModerationModule {}
