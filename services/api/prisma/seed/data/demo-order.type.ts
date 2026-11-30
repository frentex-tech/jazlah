/**
 * One demo order as planned (planDemoOrders): who, where, what, and its history up to
 * the seed's now. seedDemoOrders turns the keys into ids and snapshots.
 */
export type DemoOrder = Readonly<{
  /** `<Riyadh day>:<slot>`, the name of its seedId: the same on every run. */
  key: string;
  /** `platform` or a SeedPartnerVendor key. */
  vendor: string;
  /** A SeedCustomer user key. */
  customer: string;
  lines: readonly Readonly<{
    product: string;
    sizePosition: number;
    quantity: number;
  }>[];
  placedAt: Date;
  /** The delivery day, `yyyy-MM-dd` (Riyadh), never after the seed's today. */
  fulfilmentDate: string;
  /** Every move up to now, the first being the order placed (`from` null). */
  history: readonly Readonly<{
    from: DemoOrderStatus | null;
    to: DemoOrderStatus;
    at: Date;
  }>[];
  /** Set exactly when the last move is to `cancelled`. */
  cancelReason: string | null;
}>;

/** The statuses a demo delivery order passes through. */
export type DemoOrderStatus =
  | 'new'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';
