import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  ORDER_CANCELLATIONS,
  type OrderCancellations,
} from '../domain/ports/order-cancellations.port';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { LockOrderUseCase } from './lock-order.use-case';

/**
 * Recomputes `refundPending` of an order (QA H-8): what can still be refunded of it,
 * read live (`OrderCancellations.refundableOf`), when it is cancelled or returned; zero
 * otherwise. Under the order's lock, in the caller's transaction: every money move of a
 * cancelled or returned order calls it after its write (a status move, a refund, a card
 * refund failing or sent to the wallet, a late capture refunded). It writes the value,
 * never adds to it, so a repeat cannot drift. The column only lists and filters; a
 * refund reads what is refundable live.
 */
@Injectable()
export class SyncRefundPendingUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'setRefundPending'>,
    @Inject(ORDER_CANCELLATIONS)
    private readonly cancellations: Pick<OrderCancellations, 'refundableOf'>,
  ) {}

  execute(orderId: string): Promise<void> {
    return this.transactions.run(async () => {
      const order = await this.lockOrder.execute(orderId);
      const pending =
        order.status === 'cancelled' || order.status === 'returned'
          ? (await this.cancellations.refundableOf(order)).total
          : Money.zero();
      if (!pending.equals(order.refundPending)) {
        await this.orders.setRefundPending(orderId, pending);
      }
    });
  }
}
