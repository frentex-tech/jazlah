import type { FeedSellerApplicationStatus } from './feed-seller-application-status.type';

/** The admin applications list's filters (moderation.md §5.2); `q` matches the applicant's name, mobile or the business name. */
export type FeedSellerApplicationFilter = Readonly<{
  status?: FeedSellerApplicationStatus;
  q?: string;
}>;
