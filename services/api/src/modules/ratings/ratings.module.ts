import { CatalogModule } from '@modules/catalog';
import { VendorsModule } from '@modules/vendors';
import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { LoyaltyModule } from '@modules/loyalty';
import { OrdersModule } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { StaffModule } from '@modules/staff';
import { AdminRatingsService } from './admin-ratings.service';
import { AdminRatingsController } from './controllers/admin.controller';
import { CustomerRatingsController } from './controllers/customer.controller';
import { PublicReviewsController } from './controllers/public.controller';
import { CustomerRatingsService } from './customer-ratings.service';
import { PublicReviewsService } from './public-reviews.service';
import { RatingRequestsProcessor } from './rating-requests.processor';
import { RatingRequestsService } from './rating-requests.service';
import { RatingsScheduler } from './ratings.scheduler';

/**
 * Ratings (RAT-API-1), behind the `ratings` flag: a customer rates a received order once
 * (the `rating` loyalty bonus), the public reads a store's and a product's reviews and
 * averages, the admin hides offensive comments, and a rating request goes out 2 hours
 * after delivery.
 */
@Module({
  imports: [
    AuditModule,
    CatalogModule,
    LoyaltyModule,
    OrdersModule,
    SettingsModule,
    StaffModule,
    VendorsModule,
    QueueRegistrationModule.register({ name: QUEUE_NAMES.ratingRequests }),
  ],
  controllers: [
    CustomerRatingsController,
    PublicReviewsController,
    AdminRatingsController,
  ],
  providers: [
    CustomerRatingsService,
    PublicReviewsService,
    AdminRatingsService,
    RatingRequestsService,
    { provide: CLOCK, useClass: SystemClock },
    ...provideWorkers(RatingRequestsProcessor, RatingsScheduler),
  ],
})
export class RatingsModule {}
