import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { MediaModule } from '@modules/media';
import { OrdersModule } from '@modules/orders';
import { VendorsModule } from '@modules/vendors';
import { AdminStoriesController } from './api/controllers/admin.controller';
import { CustomerStoriesController } from './api/controllers/customer.controller';
import { PublicStoriesController } from './api/controllers/public.controller';
import { ApproveStoryUseCase } from './application/approve-story.use-case';
import { CreateStoryUseCase } from './application/create-story.use-case';
import { GetStoryUseCase } from './application/get-story.use-case';
import { ListAdminStoriesUseCase } from './application/list-admin-stories.use-case';
import { ListCustomerStoriesUseCase } from './application/list-customer-stories.use-case';
import { ListPublicStoriesUseCase } from './application/list-public-stories.use-case';
import { RejectStoryUseCase } from './application/reject-story.use-case';
import { STORY_MEDIA } from './domain/ports/story-media.port';
import { STORY_ORDERS } from './domain/ports/story-orders.port';
import { STORY_REPOSITORY } from './domain/ports/story.repository.port';
import { STORY_VENDORS } from './domain/ports/story-vendors.port';
import { MediaServiceStoryMedia } from './infrastructure/media-service-story-media';
import { OrdersStoryOrders } from './infrastructure/orders-story-orders';
import { PrismaStoryRepository } from './infrastructure/prisma-story.repository';
import { VendorDirectoryStoryVendors } from './infrastructure/vendor-directory-story-vendors';

/**
 * Pickup stories («قصص الاستلام», PLD-DES-1; FR-STR-01, FR-STR-03), four layers: a
 * customer posts a photo or video of an order they received, an admin approves or
 * rejects it (audited), and the approved ones make the public feed. Reaches orders,
 * vendors and media only through their exports, behind its own ports. Exports nothing.
 */
@Module({
  imports: [AuditModule, MediaModule, OrdersModule, VendorsModule],
  controllers: [
    CustomerStoriesController,
    AdminStoriesController,
    PublicStoriesController,
  ],
  providers: [
    CreateStoryUseCase,
    ListCustomerStoriesUseCase,
    ListAdminStoriesUseCase,
    ListPublicStoriesUseCase,
    GetStoryUseCase,
    ApproveStoryUseCase,
    RejectStoryUseCase,
    { provide: STORY_REPOSITORY, useClass: PrismaStoryRepository },
    { provide: STORY_ORDERS, useClass: OrdersStoryOrders },
    { provide: STORY_MEDIA, useClass: MediaServiceStoryMedia },
    { provide: STORY_VENDORS, useClass: VendorDirectoryStoryVendors },
    { provide: CLOCK, useClass: SystemClock },
  ],
})
export class StoriesModule {}
