/**
 * An order reached a status that earns or takes back points (from the orders outbox), or
 * one of its refunds succeeded (from the refunds module).
 */
export type OrderPointsEvent = Readonly<
  {
    /** The feed entry, completed once applied. */
    id: string;
    userId: string;
    orderId: string;
  } & (
    | {
        status: 'delivered' | 'collected' | 'cancelled' | 'returned';
        /** The items after discounts, in halalas: what points are earned on. */
        baseHalalas: number;
      }
    | { status: 'refunded'; refundId: string }
  )
>;
