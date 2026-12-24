import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';

/**
 * What the card paid on an order (contract §6.2): the sum of its captured payments, gross
 * (refunds are tracked apart), leaving out a payment captured late that the provider is
 * refunding whole. An occasion order's card part; ordinary orders keep `orderPaidParts`.
 */
@Injectable()
export class ReadCardPaidUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'capturedOfOrder' | 'hasPendingRefund'
    >,
  ) {}

  async execute(orderId: string): Promise<Money> {
    const paid: Money[] = [];
    for (const payment of await this.payments.capturedOfOrder(orderId)) {
      if (!(await this.payments.hasPendingRefund(payment.id))) {
        paid.push(payment.amount);
      }
    }
    return Money.sum(paid);
  }
}
