import { Global, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { CatalogModule } from '@modules/catalog';
import { CustomersModule } from '@modules/customers';
import {
  ORDER_OCCASION_WINDOWS,
  OrderStatsModule,
  OrdersModule,
} from '@modules/orders';
import {
  OCCASION_PAYMENT_STATUS,
  OCCASION_REQUEST_LOCK,
  PaymentsModule,
} from '@modules/payments';
import { SchedulingModule } from '@modules/scheduling';
import { SettingsModule } from '@modules/settings';
import { UsersModule } from '@modules/users';
import { PlatformVendorModule, VendorsModule } from '@modules/vendors';
import { AdminOccasionsController } from './api/controllers/admin.controller';
import { CustomerOccasionsController } from './api/controllers/customer.controller';
import { PublicOccasionsController } from './api/controllers/public.controller';
import { AcceptOccasionQuoteUseCase } from './application/accept-occasion-quote.use-case';
import { ApplyOccasionPaymentCaptureUseCase } from './application/apply-occasion-payment-capture.use-case';
import { ChooseOccasionCodBalanceUseCase } from './application/choose-occasion-cod-balance.use-case';
import { FollowOccasionOrderUseCase } from './application/follow-occasion-order.use-case';
import { PayOccasionUseCase } from './application/pay-occasion.use-case';
import { CancelMyOccasionUseCase } from './application/cancel-my-occasion.use-case';
import { CountOccasionsUseCase } from './application/count-occasions.use-case';
import { CreateOccasionRequestUseCase } from './application/create-occasion-request.use-case';
import { EstimateOccasionUseCase } from './application/estimate-occasion.use-case';
import { ExpireOccasionQuotesUseCase } from './application/expire-occasion-quotes.use-case';
import { GetAdminOccasionUseCase } from './application/get-admin-occasion.use-case';
import { GetMyOccasionUseCase } from './application/get-my-occasion.use-case';
import { GetOccasionAvailabilityUseCase } from './application/get-occasion-availability.use-case';
import { GetOccasionSettingsUseCase } from './application/get-occasion-settings.use-case';
import { ListAdminOccasionsUseCase } from './application/list-admin-occasions.use-case';
import { ListLinkableOccasionRequestsUseCase } from './application/list-linkable-occasion-requests.use-case';
import { LockOccasionRequestForLinkUseCase } from './application/lock-occasion-request-for-link.use-case';
import { ListMyOccasionsUseCase } from './application/list-my-occasions.use-case';
import { ListOccasionProductsUseCase } from './application/list-occasion-products.use-case';
import { ListOccasionTypesUseCase } from './application/list-occasion-types.use-case';
import { NotifyOccasionBalanceDueUseCase } from './application/notify-occasion-balance-due.use-case';
import { PrepareOccasionDraftUseCase } from './application/prepare-occasion-draft.use-case';
import { QuoteOccasionUseCase } from './application/quote-occasion.use-case';
import { RejectOccasionUseCase } from './application/reject-occasion.use-case';
import { RequestOccasionChangeUseCase } from './application/request-occasion-change.use-case';
import { SendOccasionRemindersUseCase } from './application/send-occasion-reminders.use-case';
import { UpdateOccasionSettingsUseCase } from './application/update-occasion-settings.use-case';
import { OCCASION_ACTOR_NAMES } from './domain/ports/occasion-actor-names.port';
import { OCCASION_ADDRESSES } from './domain/ports/occasion-addresses.port';
import { OCCASION_CATALOG } from './domain/ports/occasion-catalog.port';
import { OCCASION_CUSTOMERS } from './domain/ports/occasion-customers.port';
import { OCCASION_DAY_BOOKINGS } from './domain/ports/occasion-day-bookings.port';
import { OCCASION_NOTICES } from './domain/ports/occasion-notices.port';
import { OCCASION_OPERATIONS } from './domain/ports/occasion-operations.port';
import { OCCASION_ORDER_DESK } from './domain/ports/occasion-order-desk.port';
import { OCCASION_ORDERS } from './domain/ports/occasion-orders.port';
import { OCCASION_PAYMENTS } from './domain/ports/occasion-payments.port';
import { OCCASION_PICKUP_POINTS } from './domain/ports/occasion-pickup-points.port';
import { OCCASION_PLATFORM_PRODUCTS } from './domain/ports/occasion-platform-products.port';
import { OCCASION_PUBLIC_PRODUCTS } from './domain/ports/occasion-public-products.port';
import { OCCASION_REQUESTS } from './domain/ports/occasion-request.repository.port';
import { OCCASION_SETTINGS } from './domain/ports/occasion-settings.repository.port';
import { OCCASION_TYPES } from './domain/ports/occasion-type.repository.port';
import { CatalogOccasionPlatformProducts } from './infrastructure/catalog-occasion-platform-products';
import { CatalogOccasionPublicProducts } from './infrastructure/catalog-occasion-public-products';
import { CustomerAddressesOccasionAddresses } from './infrastructure/customer-addresses-occasion-addresses';
import { OperationsSettingsOccasionOperations } from './infrastructure/operations-settings-occasion-operations';
import { OrdersOccasionOrderDesk } from './infrastructure/orders-occasion-order-desk';
import { OrdersOccasionOrders } from './infrastructure/orders-occasion-orders';
import { OutboxOccasionNotices } from './infrastructure/outbox-occasion-notices';
import { RepositoryOccasionRequestLock } from './infrastructure/repository-occasion-request-lock';
import { RepositoryOrderOccasionWindows } from './infrastructure/repository-order-occasion-windows';
import { PaymentsOccasionPayments } from './infrastructure/payments-occasion-payments';
import { PlatformVendorOccasionPickupPoints } from './infrastructure/platform-vendor-occasion-pickup-points';
import { PricingServiceOccasionCatalog } from './infrastructure/pricing-service-occasion-catalog';
import { PrismaOccasionDayBookings } from './infrastructure/prisma-occasion-day-bookings';
import { PrismaOccasionRequestRepository } from './infrastructure/prisma-occasion-request.repository';
import { PrismaOccasionSettingsRepository } from './infrastructure/prisma-occasion-settings.repository';
import { PrismaOccasionTypeRepository } from './infrastructure/prisma-occasion-type.repository';
import { ProfilesAndStaffOccasionActorNames } from './infrastructure/profiles-and-staff-occasion-actor-names';
import { UsersOccasionCustomers } from './infrastructure/users-occasion-customers';
import { ReadOrderOccasionTypeNamesUseCase } from './application/read-order-occasion-type-names.use-case';
import { OccasionBalanceDueProcessor } from './occasion-balance-due.processor';
import { OccasionOrderEventsProcessor } from './occasion-order-events.processor';
import { OccasionOrderEventsSubscriber } from './occasion-order-events.subscriber';
import { OccasionQuoteExpiryProcessor } from './occasion-quote-expiry.processor';
import { OccasionRemindersProcessor } from './occasion-reminders.processor';
import { OccasionsScheduler } from './occasions.scheduler';

/**
 * Occasion requests (OCC-API-1, contract `docs/contracts/v11-part3/occasions.md`): a
 * customer asks for carcasses on one event day, quoted automatically under the review
 * thresholds or by an admin, then accepted and paid. Behind the `occasions` flag
 * (the admin settings are not). Four layers; quotes that run out are expired every minute
 * (queue `occasion-quote-expiry`) and on read; the balance-due notices and overdue mark
 * (`occasion-balance-due`) and the event reminders (`occasion-reminders`) run every 5 minutes; the customer's notices go through the
 * notifications outbox. The first payment makes the order (orders module) and the
 * payments are the order's; occasion orders' cancels and deliveries are followed through
 * the `occasion-order-events` queue. Global so the payments webhook (orders) reaches
 * `OCCASION_PAYMENT_STATUS` and `OCCASION_REQUEST_LOCK`, and an order answer reaches
 * `ORDER_OCCASION_WINDOWS` (a pickup occasion order's window), without importing this
 * module, as charity does. A request's linked animal is read and released through
 * `OCCASION_LINKED_ANIMALS` and `OCCASION_ANIMAL_RELEASE`, provided by the visits module
 * (global), which imports this one.
 */
@Global()
@Module({
  imports: [
    AuditModule,
    SettingsModule,
    CustomersModule,
    UsersModule,
    CatalogModule,
    SchedulingModule,
    PlatformVendorModule,
    VendorsModule,
    OrdersModule,
    OrderStatsModule,
    PaymentsModule,
    QueueRegistrationModule.register({ name: QUEUE_NAMES.occasionQuoteExpiry }),
    QueueRegistrationModule.register({ name: QUEUE_NAMES.occasionOrderEvents }),
    QueueRegistrationModule.register({ name: QUEUE_NAMES.occasionBalanceDue }),
    QueueRegistrationModule.register({ name: QUEUE_NAMES.occasionReminders }),
  ],
  controllers: [
    PublicOccasionsController,
    CustomerOccasionsController,
    AdminOccasionsController,
  ],
  providers: [
    PrepareOccasionDraftUseCase,
    EstimateOccasionUseCase,
    CreateOccasionRequestUseCase,
    ListOccasionTypesUseCase,
    ListOccasionProductsUseCase,
    GetOccasionAvailabilityUseCase,
    ListMyOccasionsUseCase,
    GetMyOccasionUseCase,
    AcceptOccasionQuoteUseCase,
    RequestOccasionChangeUseCase,
    CancelMyOccasionUseCase,
    ListAdminOccasionsUseCase,
    CountOccasionsUseCase,
    GetAdminOccasionUseCase,
    QuoteOccasionUseCase,
    RejectOccasionUseCase,
    GetOccasionSettingsUseCase,
    UpdateOccasionSettingsUseCase,
    ReadOrderOccasionTypeNamesUseCase,
    ListLinkableOccasionRequestsUseCase,
    LockOccasionRequestForLinkUseCase,
    ExpireOccasionQuotesUseCase,
    PayOccasionUseCase,
    ChooseOccasionCodBalanceUseCase,
    ApplyOccasionPaymentCaptureUseCase,
    FollowOccasionOrderUseCase,
    OccasionOrderEventsSubscriber,
    { provide: OCCASION_ORDERS, useClass: OrdersOccasionOrders },
    { provide: OCCASION_ORDER_DESK, useClass: OrdersOccasionOrderDesk },
    { provide: OCCASION_PAYMENTS, useClass: PaymentsOccasionPayments },
    {
      provide: OCCASION_PAYMENT_STATUS,
      useExisting: ApplyOccasionPaymentCaptureUseCase,
    },
    NotifyOccasionBalanceDueUseCase,
    SendOccasionRemindersUseCase,
    { provide: OCCASION_REQUEST_LOCK, useClass: RepositoryOccasionRequestLock },
    {
      provide: ORDER_OCCASION_WINDOWS,
      useClass: RepositoryOrderOccasionWindows,
    },
    { provide: OCCASION_REQUESTS, useClass: PrismaOccasionRequestRepository },
    { provide: OCCASION_SETTINGS, useClass: PrismaOccasionSettingsRepository },
    { provide: OCCASION_DAY_BOOKINGS, useClass: PrismaOccasionDayBookings },
    { provide: OCCASION_TYPES, useClass: PrismaOccasionTypeRepository },
    { provide: OCCASION_CATALOG, useClass: PricingServiceOccasionCatalog },
    {
      provide: OCCASION_PLATFORM_PRODUCTS,
      useClass: CatalogOccasionPlatformProducts,
    },
    {
      provide: OCCASION_PUBLIC_PRODUCTS,
      useClass: CatalogOccasionPublicProducts,
    },
    {
      provide: OCCASION_ADDRESSES,
      useClass: CustomerAddressesOccasionAddresses,
    },
    {
      provide: OCCASION_OPERATIONS,
      useClass: OperationsSettingsOccasionOperations,
    },
    {
      provide: OCCASION_PICKUP_POINTS,
      useClass: PlatformVendorOccasionPickupPoints,
    },
    {
      provide: OCCASION_ACTOR_NAMES,
      useClass: ProfilesAndStaffOccasionActorNames,
    },
    { provide: OCCASION_CUSTOMERS, useClass: UsersOccasionCustomers },
    { provide: OCCASION_NOTICES, useClass: OutboxOccasionNotices },
    { provide: CLOCK, useClass: SystemClock },
    ...provideWorkers(
      OccasionQuoteExpiryProcessor,
      OccasionOrderEventsProcessor,
      OccasionBalanceDueProcessor,
      OccasionRemindersProcessor,
      OccasionsScheduler,
    ),
  ],
  // Cooking reads an order's occasion type name (kitchens.md §5.7).
  exports: [
    OCCASION_PAYMENT_STATUS,
    OCCASION_REQUEST_LOCK,
    ORDER_OCCASION_WINDOWS,
    ReadOrderOccasionTypeNamesUseCase,
    // Visits links an animal to a request (animals.md §4.4).
    ListLinkableOccasionRequestsUseCase,
    LockOccasionRequestForLinkUseCase,
  ],
})
export class OccasionsModule {}
