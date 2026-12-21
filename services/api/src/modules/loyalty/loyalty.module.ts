import { Global, Module } from '@nestjs/common';
import { PRODUCT_POINTS } from '@modules/catalog';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { OrderStatsModule, OrdersModule } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { UsersModule } from '@modules/users';
import { AdminLoyaltyController } from './api/controllers/admin.controller';
import { CustomerLoyaltyController } from './api/controllers/customer.controller';
import { AdjustPointsUseCase } from './application/adjust-points.use-case';
import { ApplyOrderPointsUseCase } from './application/apply-order-points.use-case';
import { GetLoyaltyTierMembersUseCase } from './application/get-loyalty-tier-members.use-case';
import { AwardBonusPointsUseCase } from './application/award-bonus-points.use-case';
import { SumBonusPointsUseCase } from './application/sum-bonus-points.use-case';
import { ReadPointsToEarnUseCase } from './application/read-points-to-earn.use-case';
import { ExpirePointsUseCase } from './application/expire-points.use-case';
import { GetCustomerPointsUseCase } from './application/get-customer-points.use-case';
import { GetLoyaltySettingsUseCase } from './application/get-loyalty-settings.use-case';
import { GetLoyaltySummaryUseCase } from './application/get-loyalty-summary.use-case';
import { GetPointsUseCase } from './application/get-points.use-case';
import { ListCustomerPointsTransactionsUseCase } from './application/list-customer-points-transactions.use-case';
import { ListPointsTransactionsUseCase } from './application/list-points-transactions.use-case';
import { PricePointsRedemptionUseCase } from './application/price-points-redemption.use-case';
import { ProcessOrderPointsFeedUseCase } from './application/process-order-points-feed.use-case';
import { RedeemOrderPointsUseCase } from './application/redeem-order-points.use-case';
import { UpdateLoyaltySettingsUseCase } from './application/update-loyalty-settings.use-case';
import { UpdateLoyaltyTiersUseCase } from './application/update-loyalty-tiers.use-case';
import { CUSTOMER_LOOKUP } from './domain/ports/customer-lookup.port';
import { POINTS_ORDER_REFERENCES } from './domain/ports/points-order-references.port';
import { OrdersPointsOrderReferences } from './infrastructure/orders-points-order-references';
import { POINTS_ORDER_REFUNDS } from './domain/ports/points-order-refunds.port';
import { OrdersPointsOrderRefunds } from './infrastructure/orders-points-order-refunds';
import { LOYALTY_FEATURE } from './domain/ports/loyalty-feature.port';
import { LOYALTY_SETTINGS } from './domain/ports/loyalty-settings.repository.port';
import { ORDER_POINTS_FEED } from './domain/ports/order-points-feed.port';
import { POINTS_LEDGER } from './domain/ports/points-ledger.repository.port';
import { OutboxOrderPointsFeed } from './infrastructure/outbox-order-points-feed';
import { PrismaLoyaltySettingsRepository } from './infrastructure/prisma-loyalty-settings.repository';
import { PrismaPointsLedgerRepository } from './infrastructure/prisma-points-ledger.repository';
import { SettingsLoyaltyFeature } from './infrastructure/settings-loyalty-feature';
import { UsersCustomerLookup } from './infrastructure/users-customer-lookup';
import { LoyaltyMaintenanceProcessor } from './loyalty-maintenance.processor';
import { LoyaltyScheduler } from './loyalty.scheduler';

/**
 * Loyalty points (LOY-API-1), four layers (DECISIONS.md, "Loyalty and charity are
 * four-layer"): an insert-only points ledger with a locked per-customer balance, earning
 * and reversal from the orders outbox, hourly expiry, the admin rules and audited
 * adjustments, and redeeming points at checkout. Earning and redeeming wait for the
 * `loyalty` feature flag. Global only to bind the catalog's PRODUCT_POINTS (a product's
 * `pointsToEarn`) without a circular module import, as DeliveryModule binds the orders' ports.
 */
@Global()
@Module({
  imports: [
    OrderStatsModule,
    OrdersModule,
    AuditModule,
    SettingsModule,
    UsersModule,
    QueueRegistrationModule.register({ name: QUEUE_NAMES.loyaltyMaintenance }),
  ],
  controllers: [CustomerLoyaltyController, AdminLoyaltyController],
  providers: [
    GetLoyaltyTierMembersUseCase,
    GetPointsUseCase,
    ListPointsTransactionsUseCase,
    GetCustomerPointsUseCase,
    ListCustomerPointsTransactionsUseCase,
    AdjustPointsUseCase,
    GetLoyaltySettingsUseCase,
    UpdateLoyaltySettingsUseCase,
    UpdateLoyaltyTiersUseCase,
    GetLoyaltySummaryUseCase,
    ApplyOrderPointsUseCase,
    AwardBonusPointsUseCase,
    SumBonusPointsUseCase,
    ReadPointsToEarnUseCase,
    { provide: PRODUCT_POINTS, useExisting: ReadPointsToEarnUseCase },
    ProcessOrderPointsFeedUseCase,
    ExpirePointsUseCase,
    PricePointsRedemptionUseCase,
    RedeemOrderPointsUseCase,
    { provide: POINTS_LEDGER, useClass: PrismaPointsLedgerRepository },
    { provide: LOYALTY_SETTINGS, useClass: PrismaLoyaltySettingsRepository },
    { provide: ORDER_POINTS_FEED, useClass: OutboxOrderPointsFeed },
    { provide: CUSTOMER_LOOKUP, useClass: UsersCustomerLookup },
    {
      provide: POINTS_ORDER_REFERENCES,
      useClass: OrdersPointsOrderReferences,
    },
    { provide: POINTS_ORDER_REFUNDS, useClass: OrdersPointsOrderRefunds },
    { provide: LOYALTY_FEATURE, useClass: SettingsLoyaltyFeature },
    { provide: CLOCK, useClass: SystemClock },
    ...provideWorkers(LoyaltyMaintenanceProcessor, LoyaltyScheduler),
  ],
  exports: [
    GetLoyaltyTierMembersUseCase,
    AwardBonusPointsUseCase,
    SumBonusPointsUseCase,
    ReadPointsToEarnUseCase,
    PRODUCT_POINTS,
    PricePointsRedemptionUseCase,
    RedeemOrderPointsUseCase,
  ],
})
export class LoyaltyModule {}
