import type { OccasionOrderPayment } from '../occasion-order-payment.type';
import type { OccasionPaymentIntent } from '../occasion-payment-intent.type';
import type { OccasionPaymentNextAction } from '../occasion-payment-next-action.type';
import type { OccasionPaymentStart } from '../occasion-payment-start.type';
import type { OccasionPayments } from '../ports/occasion-payments.port';
import type { InMemoryOccasionOrders } from './in-memory-occasion-orders.fake';

/**
 * OccasionPayments in memory (unit tests only): `start` adds the payment, newest first, to
 * its order in an `InMemoryOccasionOrders`; the provider's page is
 * `https://pay.example.test/<paymentId>`. Set `available` false for no provider.
 */
export class InMemoryOccasionPayments implements OccasionPayments {
  available = true;
  readonly started: OccasionPaymentStart[] = [];
  readonly intents = new Map<string, OccasionPaymentIntent>();
  private next = 1;

  constructor(private readonly orders: InMemoryOccasionOrders) {}

  isAvailable(): boolean {
    return this.available;
  }

  async start(payment: OccasionPaymentStart): Promise<OccasionOrderPayment> {
    this.started.push(payment);
    const stored: OccasionOrderPayment = {
      id: `payment-${this.next++}`,
      part: payment.part,
      status: 'initiated',
      method: payment.method,
      amount: payment.amount,
      createdAt: payment.createdAt,
    };
    const state = await this.orders.stateOf(payment.orderId);
    this.orders.states.set(payment.orderId, {
      ...state,
      payments: [stored, ...state.payments],
    });
    return stored;
  }

  find(paymentId: string): Promise<OccasionOrderPayment | null> {
    for (const state of this.orders.states.values()) {
      const found = state.payments.find((p) => p.id === paymentId);
      if (found !== undefined) return Promise.resolve(found);
    }
    return Promise.resolve(null);
  }

  async openIntent(paymentId: string): Promise<OccasionPaymentIntent | null> {
    const payment = await this.find(paymentId);
    if (payment?.status !== 'initiated') return null;
    return {
      providerRef: `ref-${paymentId}`,
      redirectUrl: `https://pay.example.test/${paymentId}`,
      returnUrl: 'https://api.example.test/return',
    };
  }

  async keepIntent(
    paymentId: string,
    intent: OccasionPaymentIntent,
  ): Promise<OccasionPaymentNextAction | null> {
    const payment = await this.find(paymentId);
    if (payment?.status !== 'initiated') return null;
    this.intents.set(paymentId, intent);
    return {
      type: 'redirect',
      redirectUrl: intent.redirectUrl,
      returnUrl: intent.returnUrl,
    };
  }

  /** Marks a payment captured, as the webhook would (test helper). */
  capture(paymentId: string): void {
    for (const [id, state] of this.orders.states) {
      if (state.payments.some((p) => p.id === paymentId))
        this.orders.states.set(id, {
          ...state,
          payments: state.payments.map((p) =>
            p.id === paymentId ? { ...p, status: 'captured' } : p,
          ),
        });
    }
  }
}
