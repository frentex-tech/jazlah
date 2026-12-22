/** What an entry of the admin order timeline records (ADM-DSH-2). */
export const ORDER_TIMELINE_KINDS = [
  'status_changed',
  'payment_captured',
  'payment_failed',
  'wallet_paid',
  'wallet_restored',
  'refund_created',
  'courier_assigned',
  'delivery_rescheduled',
  'complaint_opened',
  'complaint_resolved',
  'complaint_rejected',
] as const;
