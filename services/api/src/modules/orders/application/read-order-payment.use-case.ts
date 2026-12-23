import { Inject, Injectable } from '@nestjs/common';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { Money } from '@common/money/money';
import type { Order } from '../domain/order.type';
import { ReadCardPaidUseCase } from './read-card-paid.use-case';
import { ReconcileOrderPaymentUseCase } from './reconcile-order-payment.use-case';

/** The order reconciled with its provider, its latest payment, and for an occasion order what its captured payments paid (`occasionCardPaid`, zero otherwise). */
@Injectable()
export class ReadOrderPaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'latest'>,
    private readonly reconcile: ReconcileOrderPaymentUseCase,
    private readonly cardPaid: ReadCardPaidUseCase,
  ) {}

  async execute(saved: Order) {
    const { order } = await this.reconcile.execute(saved);
    const payment =
      order.paymentMethod === 'cod' || order.paymentMethod === 'wallet'
        ? null
        : await this.payments.latest(order.id);
    const occasionCardPaid =
      order.orderType === 'occasion'
        ? await this.cardPaid.execute(order.id)
        : Money.zero();
    return { order, payment, occasionCardPaid };
  }
}
