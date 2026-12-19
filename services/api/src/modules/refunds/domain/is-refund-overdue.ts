import type { RefundRecord } from './refund-record.type';

/** How long a card refund may wait for the provider before admins see it as overdue. */
export const REFUND_OVERDUE_AFTER_MS = 24 * 60 * 60 * 1_000;

/** Whether a refund still waits for the provider more than a day after it was made. */
export function isRefundOverdue(
  refund: Pick<RefundRecord, 'status' | 'createdAt'>,
  now: Date,
): boolean {
  return (
    refund.status === 'pending' &&
    now.getTime() - refund.createdAt.getTime() > REFUND_OVERDUE_AFTER_MS
  );
}
