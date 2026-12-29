import { Global, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { MediaModule } from '@modules/media';
import { PaymentsModule, VISIT_PAYMENT_STATUS } from '@modules/payments';
import { SettingsModule } from '@modules/settings';
import { VisitBookingAdminController } from './api/controllers/visit-booking-admin.controller';
import { VisitBookingCustomerController } from './api/controllers/visit-booking-customer.controller';
import { VisitBookingVendorController } from './api/controllers/visit-booking-vendor.controller';
import { VisitPaymentReturnController } from './api/controllers/visit-payment-return.controller';
import { ActOnVendorVisitBookingUseCase } from './application/act-on-vendor-visit-booking.use-case';
import { ApplyVisitPaymentStatusUseCase } from './application/apply-visit-payment-status.use-case';
import { CancelMyVisitBookingUseCase } from './application/cancel-my-visit-booking.use-case';
import { CompleteVisitBookingsUseCase } from './application/complete-visit-bookings.use-case';
import { CreateVisitBookingUseCase } from './application/create-visit-booking.use-case';
import { ExpireVisitPaymentsUseCase } from './application/expire-visit-payments.use-case';
import { GetMyVisitBookingUseCase } from './application/get-my-visit-booking.use-case';
import { GetVisitBookingUseCase } from './application/get-visit-booking.use-case';
import { ListMyVisitBookingsUseCase } from './application/list-my-visit-bookings.use-case';
import { ListVisitBookingsUseCase } from './application/list-visit-bookings.use-case';
import { OpenVisitPaymentSessionUseCase } from './application/open-visit-payment-session.use-case';
import { PayVisitBookingUseCase } from './application/pay-visit-booking.use-case';
import { SendVisitRefundsUseCase } from './application/send-visit-refunds.use-case';
import { SendVisitRemindersUseCase } from './application/send-visit-reminders.use-case';
import { VisitBookingBooker } from './application/visit-booking-booker';
import { VisitBookingCanceller } from './application/visit-booking-canceller';
import { VisitBookingViews } from './application/visit-booking-views';
import { VisitRefundCompleter } from './application/visit-refund-completer';
import { VISIT_EARNINGS } from './domain/ports/visit-earnings.port';
import { RESERVED_ANIMALS } from './domain/ports/reserved-animal-repository.port';
import { VISIT_BOOKING_NOTICES } from './domain/ports/visit-booking-notices.port';
import { VISIT_BOOKING_PARTIES } from './domain/ports/visit-booking-parties.port';
import { VISIT_BOOKING_READER } from './domain/ports/visit-booking-reader.port';
import { VISIT_BOOKING_WALLET } from './domain/ports/visit-booking-wallet.port';
import { VISIT_BOOKINGS } from './domain/ports/visit-bookings.port';
import { VISIT_REFUND_REQUESTS } from './domain/ports/visit-refund-requests.port';
import { LedgerVisitBookingWallet } from './infrastructure/ledger-visit-booking-wallet';
import { OutboxVisitEarnings } from './infrastructure/outbox-visit-earnings';
import { OutboxVisitBookingNotices } from './infrastructure/outbox-visit-booking-notices';
import { OutboxVisitRefundRequests } from './infrastructure/outbox-visit-refund-requests';
import { PrismaReservedAnimalsRepository } from './infrastructure/prisma-reserved-animals.repository';
import { PrismaVisitBookingParties } from './infrastructure/prisma-visit-booking-parties';
import { PrismaVisitBookingRepository } from './infrastructure/prisma-visit-booking.repository';
import { RepositoryVisitBookingReader } from './infrastructure/repository-visit-booking-reader';
import { VisitRealtimeNotifications } from './infrastructure/visit-realtime-notifications';
import { VisitBookingsScheduler } from './visit-bookings.scheduler';
import { VisitCompletionProcessor } from './visit-completion.processor';
import { VisitPaymentExpiryProcessor } from './visit-payment-expiry.processor';
import { VisitRefundsProcessor } from './visit-refunds.processor';
import { VisitRemindersProcessor } from './visit-reminders.processor';
import { VisitScheduleModule } from './visit-schedule.module';

/**
 * Farm visit bookings (VIS-API-1 part B, visits.md §2, §4–§7): booking and paying (card,
 * mada, wallet), cancelling with the §4.2 refunds, the vendor's check-in / no-show /
 * cancel, the admin's read, the vendor's realtime, the customer's notifications and the
 * expiry, reminder, completion and refund jobs. Behind the `visits` flag. Global so the
 * payments webhook (orders) reaches `VISIT_PAYMENT_STATUS` without importing this
 * module, as charity's. Exports `VISIT_BOOKING_READER` for reserved animals (#167) and
 * reads their `RESERVED_ANIMALS` for the booking detail.
 */
@Global()
@Module({
  imports: [
    AuditModule,
    MediaModule,
    PaymentsModule,
    SettingsModule,
    VisitScheduleModule,
    QueueRegistrationModule.register(
      { name: QUEUE_NAMES.visitPaymentExpiry },
      { name: QUEUE_NAMES.visitReminders },
      { name: QUEUE_NAMES.visitCompletion },
      { name: QUEUE_NAMES.visitRefunds },
    ),
  ],
  controllers: [
    VisitBookingCustomerController,
    VisitBookingVendorController,
    VisitBookingAdminController,
    VisitPaymentReturnController,
  ],
  providers: [
    ActOnVendorVisitBookingUseCase,
    ApplyVisitPaymentStatusUseCase,
    CancelMyVisitBookingUseCase,
    CompleteVisitBookingsUseCase,
    CreateVisitBookingUseCase,
    ExpireVisitPaymentsUseCase,
    GetMyVisitBookingUseCase,
    GetVisitBookingUseCase,
    ListMyVisitBookingsUseCase,
    ListVisitBookingsUseCase,
    OpenVisitPaymentSessionUseCase,
    PayVisitBookingUseCase,
    SendVisitRefundsUseCase,
    SendVisitRemindersUseCase,
    VisitBookingBooker,
    VisitBookingCanceller,
    VisitBookingViews,
    VisitRefundCompleter,
    VisitRealtimeNotifications,
    { provide: VISIT_BOOKINGS, useClass: PrismaVisitBookingRepository },
    { provide: VISIT_BOOKING_PARTIES, useClass: PrismaVisitBookingParties },
    { provide: VISIT_BOOKING_WALLET, useClass: LedgerVisitBookingWallet },
    { provide: VISIT_BOOKING_NOTICES, useClass: OutboxVisitBookingNotices },
    { provide: VISIT_REFUND_REQUESTS, useClass: OutboxVisitRefundRequests },
    { provide: VISIT_EARNINGS, useClass: OutboxVisitEarnings },
    { provide: VISIT_BOOKING_READER, useClass: RepositoryVisitBookingReader },
    // The booking detail's animals (animals.md §4.5); stateless, so a second instance beside the animals module's is harmless.
    { provide: RESERVED_ANIMALS, useClass: PrismaReservedAnimalsRepository },
    {
      provide: VISIT_PAYMENT_STATUS,
      useExisting: ApplyVisitPaymentStatusUseCase,
    },
    { provide: CLOCK, useClass: SystemClock },
    ...provideWorkers(
      VisitPaymentExpiryProcessor,
      VisitRemindersProcessor,
      VisitCompletionProcessor,
      VisitRefundsProcessor,
      VisitBookingsScheduler,
    ),
  ],
  exports: [VISIT_PAYMENT_STATUS, VISIT_BOOKING_READER],
})
export class VisitBookingsModule {}
