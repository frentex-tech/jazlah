import { NotificationsModule } from '@modules/notifications';
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AppConfigModule } from '@config/app-config.module';
import { AllExceptionsFilter } from '@common/filters/all-exceptions.filter';
import { AppValidationPipe } from '@common/pipes/app-validation.pipe';
import { DatabaseModule } from '@infra/database/database.module';
import { EventBusModule } from '@infra/event-bus/event-bus.module';
import { HealthModule } from '@infra/health/health.module';
import { LoggerModule } from '@infra/logger/logger.module';
import { QueueModule } from '@infra/queue/queue.module';
import { RealtimeGateway } from '@infra/realtime/realtime.gateway';
import { RealtimeModule } from '@infra/realtime/realtime.module';
import { RateLimitModule } from '@infra/rate-limit/rate-limit.module';
import { RedisModule } from '@infra/redis/redis.module';
import { AuthModule } from '@modules/auth';
import { CatalogModule } from '@modules/catalog';
import { CoverageModule } from '@modules/coverage';
import { MediaModule } from '@modules/media';
import { CustomersModule } from '@modules/customers';
import { VendorsModule } from '@modules/vendors';
import { SettingsModule } from '@modules/settings';
import { SchedulingModule } from '@modules/scheduling';
import { CartModule } from '@modules/cart';
import { CouponsModule } from '@modules/coupons';
import { WalletModule } from '@modules/wallet';
import { PaymentsModule } from '@modules/payments';
import { OrdersModule } from '@modules/orders';
import { CheckoutModule } from '@modules/checkout';
import { DashboardModule } from '@modules/dashboard';
import { StoriesModule } from '@modules/stories';
import { DeliveryModule } from '@modules/delivery';
import { FinanceModule } from '@modules/finance';
import { RefundsModule } from '@modules/refunds';
import { OrderOperationsModule } from '@modules/orders';
import { FreshnessModule } from '@modules/freshness';
import { CharityModule } from '@modules/charity';
import { LoyaltyModule } from '@modules/loyalty';
import { ModerationModule } from '@modules/moderation';
import { OccasionsModule } from '@modules/occasions';
import { FeedModule } from '@modules/feed';
import { ComplaintsModule } from '@modules/complaints';
import { CmsModule } from '@modules/cms';
import { AdhaModule } from '@modules/adha';
import { ChatModule } from '@modules/chat';
import { VisitsModule } from '@modules/visits';
import { RatingsModule } from '@modules/ratings';
import { StaffModule } from '@modules/staff';
import { KitchensModule } from '@modules/kitchens';
import { CookingModule } from '@modules/cooking';
import { VisitsAnimalsModule } from '@modules/visits';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule,
    DatabaseModule,
    RedisModule,
    QueueModule,
    EventBusModule,
    RealtimeModule,
    RateLimitModule,
    // After RateLimitModule, always: it registers the authentication guard, which must
    // run after the rate limit guard, and the organisation status guard after it
    // (.claude/rules/http.md, "Guard order").
    AuthModule,
    HealthModule,
    MediaModule,
    VendorsModule,
    CatalogModule,
    CustomersModule,
    CoverageModule,
    SettingsModule,
    SchedulingModule,
    CartModule,
    CouponsModule,
    WalletModule,
    PaymentsModule,
    OrdersModule,
    CheckoutModule,
    DashboardModule,
    StoriesModule,
    DeliveryModule,
    RefundsModule,
    FinanceModule,
    OrderOperationsModule,
    FreshnessModule,
    NotificationsModule,
    CharityModule,
    OccasionsModule,
    FeedModule,
    LoyaltyModule,
    ComplaintsModule,
    CmsModule,
    RatingsModule,
    StaffModule,
    KitchensModule,
    CookingModule,
    AdhaModule,
    ChatModule,
    ModerationModule,
    VisitsAnimalsModule,
    VisitsModule,
  ],
  providers: [
    // The realtime gateway, registered here (not in RealtimeModule) because its
    // handshake verifies access tokens through the auth module's ACCESS_TOKEN_VERIFIER
    // binding, and infra may not import modules (R3); the entry wires the two.
    RealtimeGateway,
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_PIPE, useClass: AppValidationPipe },
  ],
})
export class AppModule {}
