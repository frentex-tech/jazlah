import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Money } from '@common/money/money';
import type { OccasionLinkedAnimal } from '../occasion-linked-animal.type';
import type { OccasionOrderCancel } from '../occasion-order-cancel.type';
import type { OccasionRequest } from '../occasion-request.type';
import type { OccasionOrderDesk } from '../ports/occasion-order-desk.port';
import type { InMemoryOccasionOrders } from './in-memory-occasion-orders.fake';

/**
 * OccasionOrderDesk that records what it was asked (unit tests only), on the orders of an
 * `InMemoryOccasionOrders`: `place` makes `order-<n>` as `pending_payment`; a cancel from
 * `preparing` on is CANCEL_NOT_ALLOWED, as the orders module answers.
 */
export class RecordedOccasionOrderDesk implements OccasionOrderDesk {
  readonly placed: {
    requestId: string;
    method: string;
    animalId?: string;
  }[] = [];
  readonly cashParts: { orderId: string; amount: number }[] = [];
  readonly cancels: OccasionOrderCancel[] = [];
  readonly unpaidCancels: string[] = [];
  private next = 1;

  constructor(private readonly orders: InMemoryOccasionOrders) {}

  place(
    request: OccasionRequest,
    method: 'mada' | 'card',
    animal: OccasionLinkedAnimal | null = null,
  ): Promise<string> {
    const id = `order-${this.next++}`;
    this.placed.push({
      requestId: request.id,
      method,
      ...(animal === null ? {} : { animalId: animal.id }),
    });
    this.orders.states.set(id, {
      id,
      number: `JZ-270104-000${this.next}`,
      status: 'pending_payment',
      payments: [],
      refunds: [],
    });
    return Promise.resolve(id);
  }

  setCashPart(orderId: string, amount: Money): Promise<void> {
    this.cashParts.push({ orderId, amount: amount.halalas });
    return Promise.resolve();
  }

  async cancelForCustomer(cancel: OccasionOrderCancel): Promise<void> {
    const state = await this.orders.stateOf(cancel.orderId);
    if (!['pending_payment', 'new', 'confirmed'].includes(state.status))
      throw new AppError(ErrorCode.CANCEL_NOT_ALLOWED);
    this.cancels.push(cancel);
    this.orders.states.set(cancel.orderId, { ...state, status: 'cancelled' });
  }

  async cancelUnpaid(orderId: string): Promise<void> {
    const state = await this.orders.stateOf(orderId);
    this.unpaidCancels.push(orderId);
    this.orders.states.set(orderId, { ...state, status: 'cancelled' });
  }
}
