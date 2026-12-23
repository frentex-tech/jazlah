import type { OrderAdhaTerms } from '../order-adha-terms.type';

/** Injection token of the OrderAdhaSlots port. */
export const ORDER_ADHA_SLOTS = Symbol('ORDER_ADHA_SLOTS');

/** The Eid al-Adha slots orders refer to, from the season: bound by the adha module (it imports this one). */
export interface OrderAdhaSlots {
  /** The window and cancel deadline of a slot; null when no slot has this id. */
  termsOf(slotId: string): Promise<OrderAdhaTerms | null>;
}
