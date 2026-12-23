import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { OccasionOrderState } from '../occasion-order-state.type';
import type { OccasionOrders } from '../ports/occasion-orders.port';

/** OccasionOrders in memory (unit tests only): set `states` by order id; `locks` lists the orders locked, in order. */
export class InMemoryOccasionOrders implements OccasionOrders {
  states = new Map<string, OccasionOrderState>();
  locks: string[] = [];

  stateOf(orderId: string): Promise<OccasionOrderState> {
    const state = this.states.get(orderId);
    if (state === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    return Promise.resolve(state);
  }

  lock(orderId: string): Promise<OccasionOrderState> {
    this.locks.push(orderId);
    return this.stateOf(orderId);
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
