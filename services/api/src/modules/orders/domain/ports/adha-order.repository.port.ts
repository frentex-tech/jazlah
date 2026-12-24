import type { AdhaOrderFilter } from '../adha-order-filter.type';
import type { AdhaSlotLineSum } from '../adha-slot-line-sum.type';
import type { Order } from '../order.type';

/** Injection token of the AdhaOrderRepository. */
export const ADHA_ORDER_REPOSITORY = Symbol('ADHA_ORDER_REPOSITORY');

/**
 * The orders that hold an Eid al-Adha slot (ADH-API-1 #131, contract §3.2, §5): not
 * cancelled, and an unpaid order past its `expiresAt` at `now` left out (released, as
 * the day capacity counts it). Reads on table `orders` and its lines, and one write:
 * clearing the slot of cancelled orders before the slot is removed.
 */
export interface AdhaOrderRepository {
  /** What these orders hold, by slot, vendor and product, in carcasses (their lines' quantities). */
  sumLines(filter: AdhaOrderFilter, now: Date): Promise<AdhaSlotLineSum[]>;

  /** These orders with their lines, unsorted. */
  list(filter: AdhaOrderFilter, now: Date): Promise<Order[]>;

  /** Clears `adhaSlotId` on the cancelled orders of these slots; answers how many. */
  releaseCancelled(slotIds: readonly string[]): Promise<number>;
}
