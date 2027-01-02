import { Global, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { CatalogModule } from '@modules/catalog';
import { CheckoutModule } from '@modules/checkout';
import {
  OCCASION_ANIMAL_RELEASE,
  OCCASION_LINKED_ANIMALS,
  OccasionsModule,
} from '@modules/occasions';
import { CustomersModule } from '@modules/customers';
import { MediaModule } from '@modules/media';
import { OrdersModule } from '@modules/orders';
import { ANIMAL_PAYMENT_STATUS, PaymentsModule } from '@modules/payments';
import { SchedulingModule } from '@modules/scheduling';
import { SettingsModule } from '@modules/settings';
import { UsersModule } from '@modules/users';
import { VendorsModule } from '@modules/vendors';
import { AnimalDepositReturnController } from './api/controllers/animal-deposit-return.controller';
import { CustomerAnimalsController } from './api/controllers/customer-animals.controller';
import { VendorAnimalsController } from './api/controllers/vendor-animals.controller';
import { AnimalOrderPricer } from './application/animal-order-pricer';
import { ApplyAnimalDepositPaymentStatusUseCase } from './application/apply-animal-deposit-payment-status.use-case';
import { CancelMyReservedAnimalUseCase } from './application/cancel-my-reserved-animal.use-case';
import { CancelReservedAnimalByVendorUseCase } from './application/cancel-reserved-animal-by-vendor.use-case';
import { ExpireAnimalDepositsUseCase } from './application/expire-animal-deposits.use-case';
import { FollowAnimalOrderUseCase } from './application/follow-animal-order.use-case';
import { ReleaseExpiredAnimalOrdersUseCase } from './application/release-expired-animal-orders.use-case';
import { GetAnimalOptionsUseCase } from './application/get-animal-options.use-case';
import { GetMyReservedAnimalUseCase } from './application/get-my-reserved-animal.use-case';
import { GetVendorReservedAnimalUseCase } from './application/get-vendor-reserved-animal.use-case';
import { FindOccasionLinkedAnimalUseCase } from './application/find-occasion-linked-animal.use-case';
import { LinkAnimalOccasionUseCase } from './application/link-animal-occasion.use-case';
import { ReleaseOccasionAnimalUseCase } from './application/release-occasion-animal.use-case';
import { ListAnimalDaysUseCase } from './application/list-animal-days.use-case';
import { ListMyReservedAnimalsUseCase } from './application/list-my-reserved-animals.use-case';
import { ListVendorAnimalProductsUseCase } from './application/list-vendor-animal-products.use-case';
import { ListVendorReservedAnimalsUseCase } from './application/list-vendor-reserved-animals.use-case';
import { PayAnimalDepositUseCase } from './application/pay-animal-deposit.use-case';
import { QuoteAnimalOrderUseCase } from './application/quote-animal-order.use-case';
import { RefundAnimalDepositUseCase } from './application/refund-animal-deposit.use-case';
import { RegisterReservedAnimalUseCase } from './application/register-reserved-animal.use-case';
import { ScheduleAnimalUseCase } from './application/schedule-animal.use-case';
import { ReservedAnimalViewLoader } from './application/reserved-animal-view-loader';
import { SendAnimalDepositRefundsUseCase } from './application/send-animal-deposit-refunds.use-case';
import { ANIMAL_DEPOSIT_DEADLINES } from './domain/ports/animal-deposit-deadlines.port';
import { ANIMAL_DEPOSIT_REFUNDS } from './domain/ports/animal-deposit-refunds.port';
import { ANIMAL_DEPOSIT_WALLET } from './domain/ports/animal-deposit-wallet.port';
import { ANIMAL_NOTICES } from './domain/ports/animal-notices.port';
import { VISIT_EARNINGS } from './domain/ports/visit-earnings.port';
import { RESERVED_ANIMAL_CATALOG } from './domain/ports/reserved-animal-catalog.port';
import { RESERVED_ANIMAL_CUSTOMERS } from './domain/ports/reserved-animal-customers.port';
import { RESERVED_ANIMAL_ORDERS } from './domain/ports/reserved-animal-orders.port';
import { RESERVED_ANIMAL_PAYMENT_VIEWS } from './domain/ports/reserved-animal-payment-views.port';
import { RESERVED_ANIMAL_PHOTOS } from './domain/ports/reserved-animal-photos.port';
import { RESERVED_ANIMALS } from './domain/ports/reserved-animal-repository.port';
import { RESERVED_ANIMAL_SETTINGS } from './domain/ports/reserved-animal-settings.port';
import { RESERVED_ANIMAL_VENDORS } from './domain/ports/reserved-animal-vendors.port';
import { CatalogReservedAnimalCatalog } from './infrastructure/catalog-reserved-animal-catalog';
import { LedgerAnimalDepositWallet } from './infrastructure/ledger-animal-deposit-wallet';
import { MediaServiceReservedAnimalPhotos } from './infrastructure/media-service-reserved-animal-photos';
import { OrdersReservedAnimalOrders } from './infrastructure/orders-reserved-animal-orders';
import { OutboxVisitEarnings } from './infrastructure/outbox-visit-earnings';
import { OutboxAnimalNotices } from './infrastructure/outbox-animal-notices';
import { PaymentsReservedAnimalPaymentViews } from './infrastructure/payments-reserved-animal-payment-views';
import { PrismaAnimalDepositDeadlines } from './infrastructure/prisma-animal-deposit-deadlines';
import { VisitScheduleReservedAnimalSettings } from './infrastructure/visit-schedule-reserved-animal-settings';
import { PrismaReservedAnimalsRepository } from './infrastructure/prisma-reserved-animals.repository';
import { UsersReservedAnimalCustomers } from './infrastructure/users-reserved-animal-customers';
import { VendorDirectoryReservedAnimalVendors } from './infrastructure/vendor-directory-reserved-animal-vendors';
import { VisitScheduleModule } from './visit-schedule.module';
import { VisitsAnimalDepositProcessor } from './visits-animal-deposit.processor';
import { VisitsAnimalOrderEventsProcessor } from './visits-animal-order-events.processor';
import { VisitsAnimalOrderEventsSubscriber } from './visits-animal-order-events.subscriber';
import { VisitsScheduler } from './visits.scheduler';

/**
 * Reserved animals (VIS-API-2 #167, animals.md): the customer and vendor routes behind the
 * `visits` flag. Register, the lists, reads, both cancels and the deposit are built: paying
 * online (mada/card) or from the wallet (`wallet` flag; the wallet module is global), the
 * payment webhook's status, the expiry job and vendor-cancel refunds (wallet at once, card
 * through the outbox and the deposit job), the schedule screen (days, options, quote) and
 * scheduling a carcass order as place-order makes one (checkout's settings, wallet and
 * payment answer), followed by the order-events job (a cancel before slaughter gives the
 * animal back `deposit_paid`, a slaughter makes it `slaughtered`). It joins the visits module once that exists. Global so the
 * payments webhook (orders) reaches `ANIMAL_PAYMENT_STATUS` without importing this module
 * (a file cycle through orders), as charity does.
 */
@Global()
@Module({
  imports: [
    AuditModule,
    PaymentsModule,
    SettingsModule,
    QueueRegistrationModule.register({
      name: QUEUE_NAMES.visitsAnimalDepositExpiry,
    }),
    QueueRegistrationModule.register({
      name: QUEUE_NAMES.visitsAnimalOrderEvents,
    }),
    CatalogModule,
    MediaModule,
    VendorsModule,
    UsersModule,
    CustomersModule,
    OrdersModule,
    SchedulingModule,
    CheckoutModule,
    OccasionsModule,
    VisitScheduleModule,
  ],
  controllers: [
    CustomerAnimalsController,
    VendorAnimalsController,
    AnimalDepositReturnController,
  ],
  providers: [
    { provide: CLOCK, useClass: SystemClock },
    { provide: RESERVED_ANIMALS, useClass: PrismaReservedAnimalsRepository },
    {
      provide: RESERVED_ANIMAL_SETTINGS,
      useClass: VisitScheduleReservedAnimalSettings,
    },
    {
      provide: RESERVED_ANIMAL_CATALOG,
      useClass: CatalogReservedAnimalCatalog,
    },
    {
      provide: RESERVED_ANIMAL_VENDORS,
      useClass: VendorDirectoryReservedAnimalVendors,
    },
    {
      provide: RESERVED_ANIMAL_CUSTOMERS,
      useClass: UsersReservedAnimalCustomers,
    },
    {
      provide: RESERVED_ANIMAL_PHOTOS,
      useClass: MediaServiceReservedAnimalPhotos,
    },
    { provide: RESERVED_ANIMAL_ORDERS, useClass: OrdersReservedAnimalOrders },
    ReservedAnimalViewLoader,
    RegisterReservedAnimalUseCase,
    ListVendorAnimalProductsUseCase,
    ListVendorReservedAnimalsUseCase,
    GetVendorReservedAnimalUseCase,
    CancelReservedAnimalByVendorUseCase,
    ListMyReservedAnimalsUseCase,
    GetMyReservedAnimalUseCase,
    PayAnimalDepositUseCase,
    CancelMyReservedAnimalUseCase,
    ListAnimalDaysUseCase,
    GetAnimalOptionsUseCase,
    QuoteAnimalOrderUseCase,
    AnimalOrderPricer,
    ScheduleAnimalUseCase,
    FollowAnimalOrderUseCase,
    ReleaseExpiredAnimalOrdersUseCase,
    VisitsAnimalOrderEventsSubscriber,
    LinkAnimalOccasionUseCase,
    FindOccasionLinkedAnimalUseCase,
    ReleaseOccasionAnimalUseCase,
    {
      provide: OCCASION_LINKED_ANIMALS,
      useExisting: FindOccasionLinkedAnimalUseCase,
    },
    {
      provide: OCCASION_ANIMAL_RELEASE,
      useExisting: ReleaseOccasionAnimalUseCase,
    },
    ApplyAnimalDepositPaymentStatusUseCase,
    RefundAnimalDepositUseCase,
    SendAnimalDepositRefundsUseCase,
    ExpireAnimalDepositsUseCase,
    {
      provide: ANIMAL_PAYMENT_STATUS,
      useExisting: ApplyAnimalDepositPaymentStatusUseCase,
    },
    {
      provide: ANIMAL_DEPOSIT_REFUNDS,
      useExisting: RefundAnimalDepositUseCase,
    },
    { provide: ANIMAL_NOTICES, useClass: OutboxAnimalNotices },
    { provide: VISIT_EARNINGS, useClass: OutboxVisitEarnings },
    { provide: ANIMAL_DEPOSIT_WALLET, useClass: LedgerAnimalDepositWallet },
    {
      provide: ANIMAL_DEPOSIT_DEADLINES,
      useClass: PrismaAnimalDepositDeadlines,
    },
    {
      provide: RESERVED_ANIMAL_PAYMENT_VIEWS,
      useClass: PaymentsReservedAnimalPaymentViews,
    },
    ...provideWorkers(
      VisitsAnimalDepositProcessor,
      VisitsScheduler,
      VisitsAnimalOrderEventsProcessor,
    ),
  ],
  exports: [
    ANIMAL_PAYMENT_STATUS,
    OCCASION_LINKED_ANIMALS,
    OCCASION_ANIMAL_RELEASE,
  ],
})
export class VisitsAnimalsModule {}
