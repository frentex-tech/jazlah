import type { CartFulfilment } from './cart-fulfilment.type';
import type { CartSlot } from './cart-slot.type';
import type { PickupPoint } from './pickup-point.type';

/** The chosen fulfilment as the cart shows it: the delivery window (an Adha cart: its slot's), or where to collect. */
export type PricedFulfilment = CartFulfilment &
  Readonly<{
    /** The delivery window, Riyadh time; null for pickup. An Adha cart: its slot's, for pickup too (null when the slot is gone). */
    window: Readonly<{ start: string; end: string }> | null;
    /** Null for delivery. */
    pickupPoint: PickupPoint | null;
    /** An Adha cart's slot (#131); null for every other cart, and when the slot is gone. */
    slot: CartSlot | null;
  }>;
