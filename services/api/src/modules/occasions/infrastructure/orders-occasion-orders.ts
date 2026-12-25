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
 * reason `late_capture`) and refunds (its refunds, with the late captures' own refunds).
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
      'listOfOrder' | 'lateRefundOf'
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
    const read = await Promise.all(
      payments.map(async (payment) => {
        const lateRefund =
          payment.status === 'captured' || payment.status === 'refunded'
            ? await this.payments.lateRefundOf(payment.id)
            : null;
        return {
          payment,
          lateRefund,
          // Only a late capture's provider refund moves a payment to `refunded`.
          late:
            payment.status === 'refunded' || lateRefund?.status === 'pending',
        };
      }),
    );
    const lateRefunds = read.flatMap(({ lateRefund, late }) =>
      late && lateRefund !== null
        ? [
            {
              id: lateRefund.id,
              amount: lateRefund.amount,
              destination: 'original' as const,
              status:
                lateRefund.status === 'refunded'
                  ? ('succeeded' as const)
                  : ('pending' as const),
              paymentId: lateRefund.paymentId,
              createdAt: lateRefund.createdAt,
            },
          ]
        : [],
    );
    return {
      id: order.id,
      number: order.number,
      status: order.status,
      payments: read.flatMap(({ payment, late }) =>
        toOccasionPayment(payment, late),
      ),
      // The order's refunds and the late captures' own (§5.3), oldest first.
      refunds: [
        ...refunds.map((refund) => ({
          id: refund.id,
          amount: refund.amount,
          destination: refund.destination,
          status: refund.status,
          paymentId: refund.paymentId,
          createdAt: refund.createdAt,
        })),
        ...lateRefunds,
      ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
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
