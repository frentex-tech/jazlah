import type { COMPLAINT_PRIORITIES } from './complaint-priorities.constants';
import type { COMPLAINT_REASONS } from './complaint-reasons.constants';
import type { COMPLAINT_STATUSES } from './complaint-statuses.constants';

/** A `complaints` row as the complaints services read it. */
export type ComplaintRow = Readonly<{
  id: string;
  number: number;
  userId: string;
  orderId: string;
  orderNumber: string;
  vendorId: string;
  reason: (typeof COMPLAINT_REASONS)[number];
  text: string;
  mediaIds: readonly string[];
  status: (typeof COMPLAINT_STATUSES)[number];
  priority: (typeof COMPLAINT_PRIORITIES)[number];
  assigneeId: string | null;
  replyToCustomer: string | null;
  note: string | null;
  refundHalalas: number;
  refundDestination: string | null;
  resolvedById: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
}>;
