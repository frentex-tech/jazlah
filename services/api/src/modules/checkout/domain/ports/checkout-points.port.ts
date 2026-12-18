import type { Money } from '@common/money/money';

export const CHECKOUT_POINTS = Symbol('CHECKOUT_POINTS');

/** Loyalty points as placing an order needs them. Call both inside the placement transaction. */
export interface CheckoutPoints {
  /**
   * What `points` take off items worth `items` after the coupon, under the customer's
   * points lock: FEATURE_DISABLED, POINTS_REDEMPTION_OUT_OF_RANGE, POINTS_INSUFFICIENT.
   */
  price(userId: string, points: number, items: Money): Promise<Money>;

  /** Records the points used by the order (POINTS_INSUFFICIENT rolls the order back). */
  redeem(userId: string, orderId: string, points: number): Promise<void>;
}
