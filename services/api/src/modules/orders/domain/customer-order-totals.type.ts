/**
 * One customer's orders, as the repository sums them: those placed (every status but
 * the uncounted, ORDER_OVERVIEW_STATUSES), the total of those that count as sales, what
 * was refunded of those same sales, and when the last was placed.
 */
export type CustomerOrderTotals = Readonly<{
  userId: string;
  orders: number;
  totalHalalas: number;
  refundedHalalas: number;
  lastOrderAt: Date;
}>;
