import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { CatalogModule } from '@modules/catalog';
import { LoyaltyModule } from '@modules/loyalty';
import { MediaModule } from '@modules/media';
import { OrdersModule } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { PlatformVendorModule, VendorsModule } from '@modules/vendors';
import { AdminStoriesController } from './api/controllers/admin.controller';
import { CustomerStoriesController } from './api/controllers/customer.controller';
import { PublicStoriesController } from './api/controllers/public.controller';
import { VendorStoriesController } from './api/controllers/vendor.controller';
import { ApproveStoryUseCase } from './application/approve-story.use-case';
import { CountStoriesUseCase } from './application/count-stories.use-case';
import { CreatePlatformStoryUseCase } from './application/create-platform-story.use-case';
import { CreateVendorStoryUseCase } from './application/create-vendor-story.use-case';
import { GetStorySettingsUseCase } from './application/get-story-settings.use-case';
import { HideStoryUseCase } from './application/hide-story.use-case';
import { ListStoryGroupsUseCase } from './application/list-story-groups.use-case';
import { ListVendorStoriesUseCase } from './application/list-vendor-stories.use-case';
import { RecordStoryViewUseCase } from './application/record-story-view.use-case';
import { UpdateStorySettingsUseCase } from './application/update-story-settings.use-case';
import { CreateStoryUseCase } from './application/create-story.use-case';
import { GetStoryUseCase } from './application/get-story.use-case';
import { ListAdminStoriesUseCase } from './application/list-admin-stories.use-case';
import { ListCustomerStoriesUseCase } from './application/list-customer-stories.use-case';
import { ListPublicStoriesUseCase } from './application/list-public-stories.use-case';
import { RejectStoryUseCase } from './application/reject-story.use-case';
import { STORY_BONUS } from './domain/ports/story-bonus.port';
import { STORY_FEATURE } from './domain/ports/story-feature.port';
import { STORY_LINKS } from './domain/ports/story-links.port';
import { STORY_MEDIA } from './domain/ports/story-media.port';
import { STORY_ORDERS } from './domain/ports/story-orders.port';
import { STORY_REPOSITORY } from './domain/ports/story.repository.port';
import { STORY_SETTINGS } from './domain/ports/story-settings.repository.port';
import { STORY_VENDORS } from './domain/ports/story-vendors.port';
import { CatalogStoryLinks } from './infrastructure/catalog-story-links';
import { LoyaltyStoryBonus } from './infrastructure/loyalty-story-bonus';
import { MediaServiceStoryMedia } from './infrastructure/media-service-story-media';
import { OrdersStoryOrders } from './infrastructure/orders-story-orders';
import { PrismaStoryRepository } from './infrastructure/prisma-story.repository';
import { PrismaStorySettingsRepository } from './infrastructure/prisma-story-settings.repository';
import { SettingsStoryFeature } from './infrastructure/settings-story-feature';
import { VendorDirectoryStoryVendors } from './infrastructure/vendor-directory-story-vendors';

/**
 * Pickup stories («قصص الاستلام», PLD-DES-1; FR-STR-01, FR-STR-03), four layers: a
 * customer posts a photo or video of an order they received, an admin approves or
 * rejects it (audited), and the approved ones make the public feed. Reaches orders,
 * vendors and media only through their exports, behind its own ports. Exports nothing.
 */
@Module({
  imports: [
    AuditModule,
    CatalogModule,
    LoyaltyModule,
    MediaModule,
    OrdersModule,
    PlatformVendorModule,
    SettingsModule,
    VendorsModule,
  ],
  controllers: [
    CustomerStoriesController,
    AdminStoriesController,
    PublicStoriesController,
    VendorStoriesController,
  ],
  providers: [
    CreateStoryUseCase,
    ListCustomerStoriesUseCase,
    ListAdminStoriesUseCase,
    ListPublicStoriesUseCase,
    GetStoryUseCase,
    ApproveStoryUseCase,
    RejectStoryUseCase,
    HideStoryUseCase,
    CreateVendorStoryUseCase,
    CreatePlatformStoryUseCase,
    ListVendorStoriesUseCase,
    ListStoryGroupsUseCase,
    RecordStoryViewUseCase,
    CountStoriesUseCase,
    GetStorySettingsUseCase,
    UpdateStorySettingsUseCase,
    { provide: STORY_REPOSITORY, useClass: PrismaStoryRepository },
    { provide: STORY_ORDERS, useClass: OrdersStoryOrders },
    { provide: STORY_MEDIA, useClass: MediaServiceStoryMedia },
    { provide: STORY_VENDORS, useClass: VendorDirectoryStoryVendors },
    { provide: STORY_SETTINGS, useClass: PrismaStorySettingsRepository },
    { provide: STORY_LINKS, useClass: CatalogStoryLinks },
    { provide: STORY_BONUS, useClass: LoyaltyStoryBonus },
    { provide: STORY_FEATURE, useClass: SettingsStoryFeature },
    { provide: CLOCK, useClass: SystemClock },
  ],
})
export class StoriesModule {}
