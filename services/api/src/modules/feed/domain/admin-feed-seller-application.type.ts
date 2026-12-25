import type { FeedNamedUser } from './feed-named-user.type';
import type { FeedSellerApplicationStatus } from './feed-seller-application-status.type';
import type { FeedSignedFile } from './feed-signed-file.type';
import type { FeedTypeRef } from './feed-type-ref.type';

/**
 * A seller application on the admin screen (moderation.md §5.2): feed.md's §3.8 fields
 * with `document` (signed on every read; null without one) in place of
 * `documentMediaId`, plus `applicant` (phone null once the account is deleted) and
 * `decidedBy`.
 */
export type AdminFeedSellerApplication = Readonly<{
  id: string;
  status: FeedSellerApplicationStatus;
  // #150: feedBanned goes in `applicant`.
  applicant: Readonly<{
    id: string;
    name: string | null;
    phone: string | null;
    isFeedSeller: boolean;
  }>;
  businessName: string;
  crNumber: string | null;
  city: string;
  types: readonly FeedTypeRef[];
  notes: string | null;
  document: FeedSignedFile | null;
  createdAt: Date;
  decidedAt: Date | null;
  decidedBy: FeedNamedUser | null;
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
}>;
