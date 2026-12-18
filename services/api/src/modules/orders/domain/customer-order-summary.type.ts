/** A customer's orders as admins see them (ADM-API-2). */
export type CustomerOrderSummary = Readonly<{
  /** Orders placed: paid, or cash on delivery; cancelled ones included. */
  ordersCount: number;
  /** What their sales came to, net of refunds, in halalas. */
  spentHalalas: number;
  /** Null when they never placed one. */
  lastOrderAt: Date | null;
}>;
