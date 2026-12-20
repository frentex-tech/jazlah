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

/** What can still be refunded of an order (`Refundable`); under the caller's order lock when it decides a refund. */
@Injectable()
export class ReadRefundableUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'latest'>,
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
      cashCollected:
        order.paymentMethod === 'cod'
          ? await this.collected.execute(order.id)
          : Money.zero(),
      payment:
        payment === null
          ? null
          : {
              id: payment.id,
              amount: payment.amount,
              captured: payment.status === 'captured',
            },
      refunds,
    });
  }
}
