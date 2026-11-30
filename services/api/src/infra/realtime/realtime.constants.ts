/** The socket gateway's namespace, as the clients connect to it. */
export const REALTIME_NAMESPACE = '/rt';

/** The realtime notifications an order change sends (rooms in `realtime-rooms.ts`). */
export const REALTIME_EVENTS = {
  /**
   * An order was placed. Payload: the order's and vendor's ids only — a recipient
   * re-reads the order through its own authorized HTTP endpoint.
   */
  orderCreated: 'order.created',
  /**
   * A committed status change. Payload: the order's id, its new status and the
   * change's timestamp — no customer data, no order object.
   */
  orderUpdated: 'order.updated',
} as const satisfies Readonly<Record<string, string>>;
