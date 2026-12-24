import type { OrderAdhaTerms } from '../order-adha-terms.type';

/** Injection token of the OrderAdhaSlots port. */
export const ORDER_ADHA_SLOTS = Symbol('ORDER_ADHA_SLOTS');

/** The Eid al-Adha slots orders refer to, from the season: bound by the adha module (it imports this one). */
export interface OrderAdhaSlots {
  /**
   * The window and cancel deadline of a slot, `cancelHoursBefore` before its start (null:
   * the season's now, what a new order fixes); null when no slot has this id.
   */
  termsOf(
    slotId: string,
    cancelHoursBefore: number | null,
  ): Promise<OrderAdhaTerms | null>;
}
