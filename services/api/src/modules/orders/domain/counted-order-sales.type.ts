import type { OrderSalesTotals } from './order-sales-totals.type';

/** Orders that count as sales over a range, as the repository sums them, with their ids for netting their refunds. */
export type CountedOrderSales = Omit<OrderSalesTotals, 'refundedHalalas'> &
  Readonly<{ orderIds: readonly string[] }>;
