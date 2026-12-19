/**
 * The audited refund actions: an admin's refund, in its transaction; a card refund the
 * provider refused, once per refund (by the system).
 */
export const REFUND_AUDIT = {
  refundCreated: { action: 'refunds.refund.created', entity: 'order' },
  cardRefundRefused: { action: 'refunds.card_refund.refused', entity: 'order' },
  cardRefundFailed: { action: 'refunds.card_refund.failed', entity: 'order' },
  cardRefundToWallet: {
    action: 'refunds.card_refund.to_wallet',
    entity: 'order',
  },
} as const;
