/** Orders that count as sales over a range (ORDER_OVERVIEW_STATUSES), and those paid cash on delivery. */
export type OrderSalesTotals = Readonly<{
  orders: number;
  totalHalalas: number;
  codOrders: number;
  codTotalHalalas: number;
}>;
