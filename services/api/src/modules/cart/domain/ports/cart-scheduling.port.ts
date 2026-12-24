import type { CartOrderType } from '../cart-order-type.type';
import type { CartSlot } from '../cart-slot.type';
import type { FulfilmentMethod } from '../fulfilment-method.type';
import type { PickupPoint } from '../pickup-point.type';

export const CART_SCHEDULING = Symbol('CART_SCHEDULING');

/** The scheduling engine as the cart needs it. */
export interface CartScheduling {
  /**
   * Nothing when the day (an Adha cart: the slot of the day, #131) can be chosen;
   * DAY_FULL or DAY_NOT_AVAILABLE (`details.reason`) otherwise, and for Adha
   * ADHA_SLOT_REQUIRED, ADHA_CUT_NOT_ALLOWED, ADHA_COOKING_NOT_ALLOWED,
   * FULFILMENT_NOT_SUPPORTED. A slot for any other cart: ADHA_SLOT_REQUIRED.
   */
  assertDayAvailable(
    request: Readonly<{
      vendorId: string;
      method: FulfilmentMethod;
      orderTypes: readonly CartOrderType[];
      date: string;
      slotId: string | null;
      /** The cart's lines: an Adha day checks their cuts, cooking and carcasses. */
      lines: readonly Readonly<{
        id: string;
        orderType: CartOrderType;
        cuttingStyleId: string | null;
        cookDishId: string | null;
        quantity: number;
      }>[];
    }>,
  ): Promise<void>;

  /** Where the store's pickup orders are collected. */
  pickupPoint(vendorId: string): Promise<PickupPoint>;

  /** An Adha slot's times; null when the season has no such slot. */
  adhaSlot(slotId: string): Promise<CartSlot | null>;
}
