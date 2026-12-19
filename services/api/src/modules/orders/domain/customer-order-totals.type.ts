/**
 * One customer's orders, as the repository sums them: those placed (every status but
 * the uncounted, ORDER_OVERVIEW_STATUSES), the total of those that count as sales, the ids
 * of those sales (to net their refunds), and when the last was placed.
 */
export type CustomerOrderTotals = Readonly<{
  userId: string;
  orders: number;
  totalHalalas: number;
  saleOrderIds: readonly string[];
  lastOrderAt: Date;
}>;
