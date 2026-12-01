import { Inject, Injectable } from '@nestjs/common';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import type { Order } from '../domain/order.type';
import { ReconcileOrderPaymentUseCase } from './reconcile-order-payment.use-case';

@Injectable()
export class ReadOrderPaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'latest'>,
    private readonly reconcile: ReconcileOrderPaymentUseCase,
  ) {}

  async execute(saved: Order) {
    const { order } = await this.reconcile.execute(saved);
    const payment =
      order.paymentMethod === 'cod' || order.paymentMethod === 'wallet'
        ? null
        : await this.payments.latest(order.id);
    return { order, payment };
  }
}
