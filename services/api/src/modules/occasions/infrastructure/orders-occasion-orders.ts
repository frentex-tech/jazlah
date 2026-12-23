import { Inject, Injectable } from '@nestjs/common';
import {
  FindOrderUseCase,
  GetOrderReferencesUseCase,
  LockOrderUseCase,
  type Order,
} from '@modules/orders';
import {
  PAYMENT_REPOSITORY,
  type PaymentAttempt,
  type PaymentRepository,
} from '@modules/payments';
import { ListOrderRefundsUseCase } from '@modules/refunds';
import type { OccasionOrderPayment } from '../domain/occasion-order-payment.type';
import type { OccasionOrderState } from '../domain/occasion-order-state.type';
import type { OccasionOrders } from '../domain/ports/occasion-orders.port';

/** `OccasionOrders` on the orders module (the order), payments (its payments) and refunds (its refunds). */
@Injectable()
export class OrdersOccasionOrders implements OccasionOrders {
  constructor(
    private readonly findOrder: FindOrderUseCase,
    private readonly lockOrder: LockOrderUseCase,
    private readonly references: GetOrderReferencesUseCase,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'listOfOrder'>,
    private readonly refunds: ListOrderRefundsUseCase,
  ) {}

  async stateOf(orderId: string): Promise<OccasionOrderState> {
    return this.withMoney(await this.findOrder.execute(orderId));
  }

  async lock(orderId: string): Promise<OccasionOrderState> {
    return this.withMoney(await this.lockOrder.execute(orderId));
  }

  async numbersOf(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    const found = await this.references.execute(orderIds);
    return new Map([...found].map(([id, reference]) => [id, reference.number]));
  }

  private async withMoney(order: Order): Promise<OccasionOrderState> {
    const [payments, refunds] = await Promise.all([
      this.payments.listOfOrder(order.id),
      this.refunds.execute(order.id),
    ]);
    return {
      id: order.id,
      number: order.number,
      status: order.status,
      payments: payments.flatMap(toOccasionPayment),
      refunds: refunds.map((refund) => ({
        id: refund.id,
        amount: refund.amount,
        destination: refund.destination,
        status: refund.status,
        paymentId: refund.paymentId,
        createdAt: refund.createdAt,
      })),
    };
  }
}

/** A payment with an occasion part; none for any other. */
function toOccasionPayment(payment: PaymentAttempt): OccasionOrderPayment[] {
  return payment.occasionPart === undefined
    ? []
    : [
        {
          id: payment.id,
          part: payment.occasionPart,
          status: payment.status,
          method: payment.method,
          amount: payment.amount,
          createdAt: payment.createdAt,
        },
      ];
}
