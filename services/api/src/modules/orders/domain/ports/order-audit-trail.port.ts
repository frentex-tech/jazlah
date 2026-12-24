export const ORDER_AUDIT_TRAIL = Symbol('ORDER_AUDIT_TRAIL');

/** One audit entry of an order. */
export type OrderAuditEntry = Readonly<{
  at: Date;
  actorId: string | null;
  metadata: Readonly<Record<string, unknown>> | null;
}>;

/**
 * The audit entries of one order (entity `order`) with `action`, oldest first: what the
 * timeline needs that no table keeps (a reschedule's new date, QA H-6). Bound by the
 * staff module, the reader of `audit_logs`.
 */
export interface OrderAuditTrail {
  entriesOf(orderId: string, action: string): Promise<OrderAuditEntry[]>;
  /** The same for another entity of the order's (a cooking job, `cooking_job`), by its id. */
  entriesOfEntity(
    entity: string,
    entityId: string,
    action: string,
  ): Promise<OrderAuditEntry[]>;
}
