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
  /**
   * A new chat message, to room `user:{id}` of each participant (chat.md §6). Payload:
   * `{ conversationId, message }`, the message as that user's GET returns it.
   */
  chatMessage: 'chat.message',
  /**
   * A participant read messages up to one, to both participants' rooms. Payload:
   * `{ conversationId, readerId, upToMessageId, readAt }`.
   */
  chatRead: 'chat.read',
  /**
   * A block or unblock between the pair changed a conversation's send state, to both
   * rooms. Payload: `{ conversationId }`; the client re-reads the conversation.
   */
  chatConversation: 'chat.conversation',
  /**
   * A visit booking became `booked`, to room `vendor:{id}` (visits.md §6). Payload:
   * `{ bookingId, vendorId, status, date, start, end, visitors }`; the dashboard re-reads.
   */
  visitBooked: 'visit.booked',
  /**
   * A `booked` visit booking was cancelled, to room `vendor:{id}`. Payload: as
   * `visit.booked` plus `cancelledBy`.
   */
  visitCancelled: 'visit.cancelled',
} as const satisfies Readonly<Record<string, string>>;
