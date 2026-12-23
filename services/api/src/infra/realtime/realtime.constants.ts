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
  /**
   * A kitchen was given a cooking job (auto or by an admin), to room `kitchen:{id}`
   * (KIT-API-2). Payload: `{ jobId }` only; the board re-reads `GET /v1/kitchen/jobs`.
   */
  kitchenJobAssigned: 'kitchen.job.assigned',
  /**
   * One of a kitchen's cooking jobs changed (meat sent, cancelled, moved to another
   * kitchen, picked up, delivered), to room `kitchen:{id}`. Payload: `{ jobId }` only.
   */
  kitchenJobUpdated: 'kitchen.job.updated',
} as const satisfies Readonly<Record<string, string>>;
