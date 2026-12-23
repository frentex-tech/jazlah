import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { cashToCollectOf, walletHeldOf, type Order } from '@modules/orders';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { ReadCollectedCashUseCase } from '@modules/delivery';
import { refundableOf } from '../domain/refundable-of';
import type { Refundable } from '../domain/refundable.type';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';

/**
 * What can still be refunded of an order (`Refundable`); under the caller's order lock
 * when it decides a refund. It reads every captured payment of the order (an occasion's
 * deposit and balance, contract §6.4). The cash the order paid counts once collected (to
 * the wallet only); a payment captured late and being refunded whole by the provider
 * counts nothing.
 */
@Injectable()
export class ReadRefundableUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'capturedOfOrder' | 'hasPendingRefund'
    >,
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'listOf'>,
    @Inject(ReadCollectedCashUseCase)
    private readonly collected: Pick<ReadCollectedCashUseCase, 'execute'>,
  ) {}

  async execute(order: Order): Promise<Refundable> {
    const captured = await this.payments.capturedOfOrder(order.id);
    const payments = [];
    for (const payment of captured) {
      payments.push({
        id: payment.id,
        amount: payment.amount,
        // Captured late on a cancelled order: the provider is refunding it already.
        captured: !(await this.payments.hasPendingRefund(payment.id)),
      });
    }
    const refunds = await this.refunds.listOf(order.id);
    return refundableOf({
      walletHeld: walletHeldOf(order),
      cashCollected: await this.cashOf(order),
      payments,
      refunds,
    });
  }

  /**
   * Cash the order paid (`cashToCollectOf`: a COD order's, or an occasion balance in cash):
   * a courier's collections, or at the pickup counter all of it once collected.
   */
  private async cashOf(order: Order): Promise<Money> {
    const toCollect = cashToCollectOf(order);
    if (order.paymentMethod !== 'cod' && toCollect.halalas === 0) {
      return Money.zero();
    }
    if (order.fulfilment === 'pickup' && order.status === 'collected') {
      return toCollect;
    }
    return this.collected.execute(order.id);
  }
}
