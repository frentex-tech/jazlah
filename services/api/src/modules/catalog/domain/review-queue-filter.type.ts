import type { ReviewQueueKind } from './review-queue-kind.type';
import type { ReviewQueueStatus } from './review-queue-statuses.constants';

/** Which items to read: waiting ones by default, every kind and vendor when left out. */
export type ReviewQueueFilter = Readonly<{
  status?: ReviewQueueStatus;
  kind?: ReviewQueueKind;
  vendorId?: string;
}>;
