/** What an order's points were earned on and how much of the order was refunded, in halalas. */
export type OrderRefundShare = Readonly<{
  /** The items after discounts (points included), as points are earned on. */
  baseHalalas: number;
  /** The order's succeeded refunds so far, the delivery fee included. */
  refundedHalalas: number;
}>;
