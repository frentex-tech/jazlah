import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { CatalogModule } from '@modules/catalog';
import { CustomersModule } from '@modules/customers';
import { SchedulingModule } from '@modules/scheduling';
import { SettingsModule } from '@modules/settings';
import { UsersModule } from '@modules/users';
import { PlatformVendorModule, VendorsModule } from '@modules/vendors';
import { AdminOccasionsController } from './api/controllers/admin.controller';
import { CustomerOccasionsController } from './api/controllers/customer.controller';
import { PublicOccasionsController } from './api/controllers/public.controller';
import { AcceptOccasionQuoteUseCase } from './application/accept-occasion-quote.use-case';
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
import { ListMyOccasionsUseCase } from './application/list-my-occasions.use-case';
import { ListOccasionProductsUseCase } from './application/list-occasion-products.use-case';
import { ListOccasionTypesUseCase } from './application/list-occasion-types.use-case';
import { PrepareOccasionDraftUseCase } from './application/prepare-occasion-draft.use-case';
import { QuoteOccasionUseCase } from './application/quote-occasion.use-case';
import { RejectOccasionUseCase } from './application/reject-occasion.use-case';
import { RequestOccasionChangeUseCase } from './application/request-occasion-change.use-case';
import { UpdateOccasionSettingsUseCase } from './application/update-occasion-settings.use-case';
import { OCCASION_ACTOR_NAMES } from './domain/ports/occasion-actor-names.port';
import { OCCASION_ADDRESSES } from './domain/ports/occasion-addresses.port';
import { OCCASION_CATALOG } from './domain/ports/occasion-catalog.port';
import { OCCASION_CUSTOMERS } from './domain/ports/occasion-customers.port';
import { OCCASION_DAY_BOOKINGS } from './domain/ports/occasion-day-bookings.port';
import { OCCASION_NOTICES } from './domain/ports/occasion-notices.port';
import { OCCASION_OPERATIONS } from './domain/ports/occasion-operations.port';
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
import { OutboxOccasionNotices } from './infrastructure/outbox-occasion-notices';
import { PlatformVendorOccasionPickupPoints } from './infrastructure/platform-vendor-occasion-pickup-points';
import { PricingServiceOccasionCatalog } from './infrastructure/pricing-service-occasion-catalog';
import { PrismaOccasionDayBookings } from './infrastructure/prisma-occasion-day-bookings';
import { PrismaOccasionRequestRepository } from './infrastructure/prisma-occasion-request.repository';
import { PrismaOccasionSettingsRepository } from './infrastructure/prisma-occasion-settings.repository';
import { PrismaOccasionTypeRepository } from './infrastructure/prisma-occasion-type.repository';
import { ProfilesAndStaffOccasionActorNames } from './infrastructure/profiles-and-staff-occasion-actor-names';
import { UsersOccasionCustomers } from './infrastructure/users-occasion-customers';
import { ReadOrderOccasionTypeNamesUseCase } from './application/read-order-occasion-type-names.use-case';
import { OccasionQuoteExpiryProcessor } from './occasion-quote-expiry.processor';
import { OccasionsScheduler } from './occasions.scheduler';

/**
 * Occasion requests (OCC-API-1, contract `docs/contracts/v11-part3/occasions.md`): a
 * customer asks for carcasses on one event day, quoted automatically under the review
 * thresholds or by an admin, then accepted and paid (#122). Behind the `occasions` flag
 * (the admin settings are not). Four layers; quotes that run out are expired every minute
 * (queue `occasion-quote-expiry`) and on read; the customer's notices go through the
 * notifications outbox.
 */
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
    QueueRegistrationModule.register({ name: QUEUE_NAMES.occasionQuoteExpiry }),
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
    ExpireOccasionQuotesUseCase,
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
    ...provideWorkers(OccasionQuoteExpiryProcessor, OccasionsScheduler),
  ],
  // Cooking reads an order's occasion type name (kitchens.md §5.7).
  exports: [ReadOrderOccasionTypeNamesUseCase],
})
export class OccasionsModule {}
