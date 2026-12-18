/** The audited refund actions, written in the refund's transaction when an admin makes one. */
export const REFUND_AUDIT = {
  refundCreated: { action: 'refunds.refund.created', entity: 'order' },
} as const;
