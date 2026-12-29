import type { ReservedAnimalOrder } from '../reserved-animal-order.type';

export const RESERVED_ANIMAL_ORDERS = Symbol('RESERVED_ANIMAL_ORDERS');

/** Animals' schedule orders (the orders module); reads only. */
export interface ReservedAnimalOrders {
  /** Each order by id; unknown ids are left out. */
  ordersOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalOrder>>;
}
