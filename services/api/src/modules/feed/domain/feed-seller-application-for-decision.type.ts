import type { FeedSellerApplicationStatus } from './feed-seller-application-status.type';

/** A seller application as an approve or reject needs it, read under its row lock; `applicantName` is null when they have none. */
export type FeedSellerApplicationForDecision = Readonly<{
  id: string;
  userId: string;
  status: FeedSellerApplicationStatus;
  applicantName: string | null;
}>;
