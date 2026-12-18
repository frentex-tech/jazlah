/**
 * Orders that count as sales over a range (ORDER_OVERVIEW_STATUSES), those paid cash on
 * delivery, and what was refunded of those same orders (a cancelled or returned order is
 * not counted, so neither is the refund that cancelled it).
 */
export type OrderSalesTotals = Readonly<{
  orders: number;
  totalHalalas: number;
  codOrders: number;
  codTotalHalalas: number;
  refundedHalalas: number;
}>;
