import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { OccasionOrderState } from '../occasion-order-state.type';
import type { OccasionOrders } from '../ports/occasion-orders.port';

/**
 * OccasionOrders in memory (unit tests only): set `states` by order id, and `cancelledFroms`
 * for what a cancelled one was cancelled from (default `new`); `locks` lists the orders
 * locked, in order; `closeReasons` what `closeReasonOf` answers (default null).
 */
export class InMemoryOccasionOrders implements OccasionOrders {
  states = new Map<string, OccasionOrderState>();
  locks: string[] = [];
  cancelledFroms = new Map<string, string>();
  closeReasons = new Map<string, string>();

  stateOf(orderId: string): Promise<OccasionOrderState> {
    const state = this.states.get(orderId);
    if (state === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    return Promise.resolve(state);
  }

  lock(orderId: string): Promise<OccasionOrderState> {
    this.locks.push(orderId);
    return this.stateOf(orderId);
  }

  async cancelledFrom(orderId: string): Promise<string | null> {
    const { status } = await this.stateOf(orderId);
    return status === 'cancelled'
      ? (this.cancelledFroms.get(orderId) ?? 'new')
      : null;
  }

  closeReasonOf(orderId: string): Promise<string | null> {
    return Promise.resolve(this.closeReasons.get(orderId) ?? null);
  }

  numbered(text: string): Promise<readonly string[]> {
    const suffix = text.trim().toLowerCase();
    return Promise.resolve(
      /\d/.test(suffix)
        ? [...this.states.values()]
            .filter((state) => state.number.toLowerCase().endsWith(suffix))
            .map((state) => state.id)
        : [],
    );
  }

  numbersOf(orderIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    return Promise.resolve(
      new Map(
        orderIds.flatMap((id) => {
          const state = this.states.get(id);
          return state === undefined ? [] : [[id, state.number] as const];
        }),
      ),
    );
  }
}
