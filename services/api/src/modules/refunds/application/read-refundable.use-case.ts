import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { walletHeldOf, type Order } from '@modules/orders';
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
 * when it decides a refund. A COD order counts the cash it paid (to the wallet only); a
 * payment captured late and being refunded whole by the provider counts nothing.
 */
@Injectable()
export class ReadRefundableUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'latest' | 'hasPendingRefund'
    >,
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'listOf'>,
    @Inject(ReadCollectedCashUseCase)
    private readonly collected: Pick<ReadCollectedCashUseCase, 'execute'>,
  ) {}

  async execute(order: Order): Promise<Refundable> {
    const payment = await this.payments.latest(order.id);
    const refunds = await this.refunds.listOf(order.id);
    return refundableOf({
      walletHeld: walletHeldOf(order),
      cashCollected: await this.cashOf(order),
      payment:
        payment === null
          ? null
          : {
              id: payment.id,
              amount: payment.amount,
              // Captured late on a cancelled order: the provider is refunding it already.
              captured:
                payment.status === 'captured' &&
                !(await this.payments.hasPendingRefund(payment.id)),
            },
      refunds,
    });
  }

  /** Cash a COD order paid: a courier's collections, or at the pickup counter its total less the wallet part once collected. */
  private async cashOf(order: Order): Promise<Money> {
    if (order.paymentMethod !== 'cod') return Money.zero();
    if (order.fulfilment === 'pickup' && order.status === 'collected') {
      return order.total.subtract(walletHeldOf(order));
    }
    return this.collected.execute(order.id);
  }
}
