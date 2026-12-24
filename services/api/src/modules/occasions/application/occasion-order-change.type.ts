/** An occasion order's status change, as the order-events job carries it (`OrderStatusChangedEvent`). */
export type OccasionOrderChange = Readonly<{
  orderId: string;
  /** The order's status before (`OrderStatus`). */
  from: string;
  to: 'cancelled' | 'returned' | 'delivered' | 'collected';
  /** Who moved it: `customer`, `admin`, `vendor` or `system`. */
  actorType: string;
}>;
