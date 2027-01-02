import { forwardRef, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { SchedulingModule } from '@modules/scheduling';
import { PaymentsModule } from '@modules/payments';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { ReleaseWalletHoldsUseCase } from './application/release-wallet-holds.use-case';
import { RestoreOrderWalletPartUseCase } from './application/restore-order-wallet-part.use-case';
import { TakeOrderWalletPartUseCase } from './application/take-order-wallet-part.use-case';
import { WalletHoldReleaseProcessor } from './wallet-hold-release.processor';
import { WalletHoldReleaseScheduler } from './wallet-hold-release.scheduler';
import { RetryLateRefundsUseCase } from './application/retry-late-refunds.use-case';
import { LateRefundsProcessor } from './late-refunds.processor';
import { LateRefundsScheduler } from './late-refunds.scheduler';
import { RecheckCancelledPaymentsUseCase } from './application/recheck-cancelled-payments.use-case';
import { CancelledPaymentRecheckProcessor } from './cancelled-payment-recheck.processor';
import { CancelledPaymentRecheckScheduler } from './cancelled-payment-recheck.scheduler';
import { WebPaymentReturnController } from './api/controllers/web-payment-return.controller';
import { AdminOrdersController } from './api/controllers/admin.controller';
import { CustomerOrdersController } from './api/controllers/customer.controller';
import { VendorOrdersController } from './api/controllers/vendor.controller';
import { CreateOrderUseCase } from './application/create-order.use-case';
import { ExportOrdersUseCase } from './application/export-orders.use-case';
import { ListAdhaOrdersUseCase } from './application/list-adha-orders.use-case';
import { ReadOrderAdhaTermsUseCase } from './application/read-order-adha-terms.use-case';
import { ReadOrderOccasionWindowUseCase } from './application/read-order-occasion-window.use-case';
import { SumAdhaBookingsUseCase } from './application/sum-adha-bookings.use-case';
import { ReleaseCancelledAdhaOrdersUseCase } from './application/release-cancelled-adha-orders.use-case';
import { PrismaAdhaOrderRepository } from './infrastructure/prisma-adha-order.repository';
import { ADHA_ORDER_REPOSITORY } from './domain/ports/adha-order.repository.port';
import { GetOrderBoardUseCase } from './application/get-order-board.use-case';
import { FindOrderCourierUseCase } from './application/find-order-courier.use-case';
import { ReadOrderCancellationUseCase } from './application/read-order-cancellation.use-case';
import { FindAdminOrderUseCase } from './application/find-admin-order.use-case';
import { FindCustomerOrderUseCase } from './application/find-customer-order.use-case';
import { FindOrderUseCase } from './application/find-order.use-case';
import { FindVendorOrderUseCase } from './application/find-vendor-order.use-case';
import { ListAdminOrdersUseCase } from './application/list-admin-orders.use-case';
import { SyncRefundPendingUseCase } from './application/sync-refund-pending.use-case';
import { ListCustomerOrdersUseCase } from './application/list-customer-orders.use-case';
import { ListVendorOrdersUseCase } from './application/list-vendor-orders.use-case';
import { ReadOrderTimelineUseCase } from './application/read-order-timeline.use-case';
import { UpdateOrderInternalNoteUseCase } from './application/update-order-internal-note.use-case';
import { TransitionOrderUseCase } from './application/transition-order.use-case';
import { LockOrderUseCase } from './application/lock-order.use-case';
import { RescheduleOrderUseCase } from './application/reschedule-order.use-case';
import { ListRescheduleDaysUseCase } from './application/list-reschedule-days.use-case';
import { ReadExpiredCapacityUseCase } from './application/read-expired-capacity.use-case';
import { ReadExpiredAdhaCarcassesUseCase } from './application/read-expired-adha-carcasses.use-case';
import { ExpireOrderUseCase } from './application/expire-order.use-case';
import { ExpireOrdersForDayUseCase } from './application/expire-orders-for-day.use-case';
import { EnsurePaymentSessionUseCase } from './application/ensure-payment-session.use-case';
import { ApplyPaymentStatusUseCase } from './application/apply-payment-status.use-case';
import { ReconcileOrderPaymentUseCase } from './application/reconcile-order-payment.use-case';
import { ReceivePaymentWebhookUseCase } from './application/receive-payment-webhook.use-case';
import { RetryOrderPaymentUseCase } from './application/retry-order-payment.use-case';
import { PaymentWebhooksController } from './api/controllers/payment-webhook.controller';
import { FakePaymentPagesController } from './api/controllers/fake-payment-pages.controller';
import { SetOrderCashPartUseCase } from './application/set-order-cash-part.use-case';
import { ReadCardPaidUseCase } from './application/read-card-paid.use-case';
import { ReadOrderPaymentUseCase } from './application/read-order-payment.use-case';
import { ExpireOrderPageUseCase } from './application/expire-order-page.use-case';
import { OrderDetailResponder } from './api/order-detail-responder';
import { ReadCanComplainUseCase } from './application/read-can-complain.use-case';
import { PrismaOrderRepository } from './infrastructure/prisma-order.repository';
import { OrderRealtimeNotifications } from './infrastructure/order-realtime-notifications';
import { ACTIVE_ORDER_LOOKUP } from './domain/ports/active-order-lookup.port';
import { ORDER_ADDRESS_USAGE } from './domain/ports/order-address-usage.port';
import { ORDER_REPOSITORY } from './domain/ports/order.repository.port';

/**
 * Orders: making an order (ORD-API-1), guarded state transitions and COD confirmation
 * (ORD-API-2), plus the lists and details of each audience (ORD-API-3), payments and
 * their expiry, and the wallet part of a payment (PAY-API-1): taken at placement or a new
 * attempt, given back when the online part fails or the unpaid order expires (the wallet
 * module binds `ORDER_WALLET`). Cancelling with a refund is the refunds module's, which
 * binds `ORDER_CANCELLATIONS` (the detail's `canCancel` and `refunds`); the adha module
 * binds `ORDER_ADHA_SLOTS` (an Eid al-Adha order's slot and cancel deadline); the
 * occasions module binds `ORDER_OCCASION_WINDOWS` (a pickup occasion order's window).
 */
@Module({
  // Through forwardRef: the file imports are circular (scheduling imports settings,
  // which imports ORDER_TYPES from this module's index), and the lazy reference keeps
  // the decorator from capturing a half-evaluated SchedulingModule.
  imports: [
    AuditModule,
    PaymentsModule,
    forwardRef(() => SchedulingModule),
    QueueRegistrationModule.register({ name: QUEUE_NAMES.walletHoldRelease }),
    QueueRegistrationModule.register({ name: QUEUE_NAMES.lateRefunds }),
    QueueRegistrationModule.register({
      name: QUEUE_NAMES.cancelledPaymentRecheck,
    }),
  ],
  controllers: [
    CustomerOrdersController,
    VendorOrdersController,
    PaymentWebhooksController,
    FakePaymentPagesController,
    AdminOrdersController,
    WebPaymentReturnController,
  ],
  providers: [
    CreateOrderUseCase,
    FindCustomerOrderUseCase,
    FindOrderUseCase,
    FindVendorOrderUseCase,
    FindAdminOrderUseCase,
    FindOrderCourierUseCase,
    ReadOrderCancellationUseCase,
    GetOrderBoardUseCase,
    ExportOrdersUseCase,
    SumAdhaBookingsUseCase,
    ReleaseCancelledAdhaOrdersUseCase,
    ListAdhaOrdersUseCase,
    ReadOrderAdhaTermsUseCase,
    ReadOrderOccasionWindowUseCase,
    PrismaAdhaOrderRepository,
    { provide: ADHA_ORDER_REPOSITORY, useExisting: PrismaAdhaOrderRepository },
    ListCustomerOrdersUseCase,
    ListVendorOrdersUseCase,
    ListAdminOrdersUseCase,
    SyncRefundPendingUseCase,
    TransitionOrderUseCase,
    UpdateOrderInternalNoteUseCase,
    ReadOrderTimelineUseCase,
    ReadCanComplainUseCase,
    LockOrderUseCase,
    RescheduleOrderUseCase,
    ListRescheduleDaysUseCase,
    ReadExpiredCapacityUseCase,
    ReadExpiredAdhaCarcassesUseCase,
    ExpireOrderUseCase,
    ExpireOrdersForDayUseCase,
    EnsurePaymentSessionUseCase,
    ApplyPaymentStatusUseCase,
    ReconcileOrderPaymentUseCase,
    ReceivePaymentWebhookUseCase,
    ReadOrderPaymentUseCase,
    ReadCardPaidUseCase,
    SetOrderCashPartUseCase,
    ExpireOrderPageUseCase,
    OrderDetailResponder,
    RetryOrderPaymentUseCase,
    TakeOrderWalletPartUseCase,
    RestoreOrderWalletPartUseCase,
    ReleaseWalletHoldsUseCase,
    RetryLateRefundsUseCase,
    RecheckCancelledPaymentsUseCase,
    ...provideWorkers(
      WalletHoldReleaseProcessor,
      WalletHoldReleaseScheduler,
      LateRefundsProcessor,
      LateRefundsScheduler,
      CancelledPaymentRecheckProcessor,
      CancelledPaymentRecheckScheduler,
    ),
    PrismaOrderRepository,
    OrderRealtimeNotifications,
    { provide: ORDER_REPOSITORY, useExisting: PrismaOrderRepository },
    { provide: ORDER_ADDRESS_USAGE, useExisting: PrismaOrderRepository },
    { provide: ACTIVE_ORDER_LOOKUP, useExisting: PrismaOrderRepository },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [
    SetOrderCashPartUseCase,
    RescheduleOrderUseCase,
    ListRescheduleDaysUseCase,
    LockOrderUseCase,
    CreateOrderUseCase,
    FindCustomerOrderUseCase,
    FindOrderUseCase,
    TransitionOrderUseCase,
    ReadExpiredCapacityUseCase,
    ReadExpiredAdhaCarcassesUseCase,
    ExpireOrderUseCase,
    ExpireOrdersForDayUseCase,
    EnsurePaymentSessionUseCase,
    ReconcileOrderPaymentUseCase,
    RetryOrderPaymentUseCase,
    TakeOrderWalletPartUseCase,
    ReadOrderCancellationUseCase,
    SyncRefundPendingUseCase,
    ApplyPaymentStatusUseCase,
    OrderDetailResponder,
    SumAdhaBookingsUseCase,
    ReleaseCancelledAdhaOrdersUseCase,
    ListAdhaOrdersUseCase,
    ReadOrderAdhaTermsUseCase,
    ORDER_ADDRESS_USAGE,
    ACTIVE_ORDER_LOOKUP,
  ],
})
export class OrdersModule {}
