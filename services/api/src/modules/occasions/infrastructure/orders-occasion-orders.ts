import { Inject, Injectable } from '@nestjs/common';
import {
  FindOccasionOrdersNumberedUseCase,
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

/**
 * shortcut: a search answers at most this many orders (the newest); bound the queue's
 * search with a join if a number suffix ever matches more.
 */
const SEARCH_LIMIT = 200;

/**
 * `OccasionOrders` on the orders module (the order), payments (its payments; one captured
 * late is marked `late`: refunded whole by the provider or being refunded, `Refund`
 * reason `late_capture`) and refunds (its refunds).
 */
@Injectable()
export class OrdersOccasionOrders implements OccasionOrders {
  constructor(
    private readonly findOrder: FindOrderUseCase,
    private readonly lockOrder: LockOrderUseCase,
    private readonly references: GetOrderReferencesUseCase,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'listOfOrder' | 'hasPendingRefund'
    >,
    private readonly refunds: ListOrderRefundsUseCase,
    private readonly numberedOrders: FindOccasionOrdersNumberedUseCase,
  ) {}

  async stateOf(orderId: string): Promise<OccasionOrderState> {
    return this.withMoney(await this.findOrder.execute(orderId));
  }

  async lock(orderId: string): Promise<OccasionOrderState> {
    return this.withMoney(await this.lockOrder.execute(orderId));
  }

  async cancelledFrom(orderId: string): Promise<string | null> {
    const order = await this.findOrder.execute(orderId);
    return order.status === 'cancelled'
      ? (order.history.at(-1)?.from ?? null)
      : null;
  }

  async closeReasonOf(orderId: string): Promise<string | null> {
    const order = await this.findOrder.execute(orderId);
    return order.status === 'cancelled' || order.status === 'returned'
      ? (order.cancelReason ?? order.history.at(-1)?.note ?? null)
      : null;
  }

  numbered(text: string): Promise<readonly string[]> {
    return this.numberedOrders.execute(text, SEARCH_LIMIT);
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
      payments: (
        await Promise.all(
          payments.map(async (payment) =>
            toOccasionPayment(
              payment,
              // Only a late capture's provider refund moves a payment to `refunded`.
              payment.status === 'refunded' ||
                (payment.status === 'captured' &&
                  (await this.payments.hasPendingRefund(payment.id))),
            ),
          ),
        )
      ).flat(),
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
function toOccasionPayment(
  payment: PaymentAttempt,
  late: boolean,
): OccasionOrderPayment[] {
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
          late,
        },
      ];
}
