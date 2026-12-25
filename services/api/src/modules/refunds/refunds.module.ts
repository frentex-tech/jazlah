import { Global, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { provideWorkers } from '@infra/queue/provide-workers';
import { QueueRegistrationModule } from '@infra/queue/queue-registration.module';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { DeliveryModule } from '@modules/delivery';
import {
  ORDER_CANCELLATIONS,
  ORDER_REFUND_TOTALS,
  OrdersModule,
} from '@modules/orders';
import { PaymentsModule } from '@modules/payments';
import { SettingsModule } from '@modules/settings';
import { AdminRefundsController } from './api/controllers/admin.controller';
import { CustomerRefundsController } from './api/controllers/customer.controller';
import { CancelOrderUseCase } from './application/cancel-order.use-case';
import { RefundReturnedOrderUseCase } from './application/refund-returned-order.use-case';
import { ListOrderRefundsUseCase } from './application/list-order-refunds.use-case';
import { ListStuckCardRefundsUseCase } from './application/list-stuck-card-refunds.use-case';
import { QuoteOrderCancellationUseCase } from './application/quote-order-cancellation.use-case';
import { ReadRefundableUseCase } from './application/read-refundable.use-case';
import { RefundOrderByChoiceUseCase } from './application/refund-order-by-choice.use-case';
import { RefundOrderUseCase } from './application/refund-order.use-case';
import { SendCardRefundToWalletUseCase } from './application/send-card-refund-to-wallet.use-case';
import { SendCardRefundsUseCase } from './application/send-card-refunds.use-case';
import { SumRefundsForOrdersUseCase } from './application/sum-refunds-for-orders.use-case';
import { ListRefundsBetweenUseCase } from './application/list-refunds-between.use-case';
import { SumRefundsUseCase } from './application/sum-refunds.use-case';
import { CardRefundsProcessor } from './card-refunds.processor';
import { CardRefundsScheduler } from './card-refunds.scheduler';
import { REFUND_REPOSITORY } from './domain/ports/refund.repository.port';
import { PrismaRefundRepository } from './infrastructure/prisma-refund.repository';
import { RefundsOrderCancellations } from './infrastructure/refunds-order-cancellations';
import { RefundsOrderRefundTotals } from './infrastructure/refunds-order-refund-totals';

/**
 * Refunds and cancelling orders (CAN-API-1, four layers, flag `cancellation`): refunds
 * to the wallet or the card (`order_refunds`), the cancel endpoints, the card-refunds
 * job. Global only to bind the orders module's `ORDER_CANCELLATIONS` and `ORDER_REFUND_TOTALS` without a circular
 * module import. The wallet module is global (`RecordWalletMovementUseCase`).
 */
@Global()
@Module({
  imports: [
    AuditModule,
    OrdersModule,
    DeliveryModule,
    PaymentsModule,
    SettingsModule,
    QueueRegistrationModule.register({ name: QUEUE_NAMES.cardRefunds }),
  ],
  controllers: [CustomerRefundsController, AdminRefundsController],
  providers: [
    PrismaRefundRepository,
    { provide: REFUND_REPOSITORY, useExisting: PrismaRefundRepository },
    ReadRefundableUseCase,
    RefundOrderUseCase,
    RefundOrderByChoiceUseCase,
    ListOrderRefundsUseCase,
    ListStuckCardRefundsUseCase,
    CancelOrderUseCase,
    RefundReturnedOrderUseCase,
    QuoteOrderCancellationUseCase,
    SendCardRefundToWalletUseCase,
    SendCardRefundsUseCase,
    SumRefundsUseCase,
    ListRefundsBetweenUseCase,
    SumRefundsForOrdersUseCase,
    ...provideWorkers(CardRefundsProcessor, CardRefundsScheduler),
    RefundsOrderCancellations,
    { provide: ORDER_CANCELLATIONS, useExisting: RefundsOrderCancellations },
    RefundsOrderRefundTotals,
    { provide: ORDER_REFUND_TOTALS, useExisting: RefundsOrderRefundTotals },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [
    ORDER_CANCELLATIONS,
    ORDER_REFUND_TOTALS,
    RefundOrderUseCase,
    RefundOrderByChoiceUseCase,
    ReadRefundableUseCase,
    SumRefundsUseCase,
    ListRefundsBetweenUseCase,
    SumRefundsForOrdersUseCase,
    CancelOrderUseCase,
    ListOrderRefundsUseCase,
  ],
})
export class RefundsModule {}
