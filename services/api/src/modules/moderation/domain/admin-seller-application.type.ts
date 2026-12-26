import type { FeedTypeRef } from './feed-type-ref.type';
import type { NamedUserRef } from './named-user-ref.type';
import type { SellerApplicationStatus } from './seller-application-status.type';
import type { SignedFile } from './signed-file.type';

/**
 * A seller application on the admin screen (contract §5.2): feed.md's §3.8 fields with
 * `document` (signed on every read) in place of `documentMediaId`, plus `applicant` and
 * `decidedBy`. Moderation adds `allowedActions`.
 */
export type AdminSellerApplication = Readonly<{
  id: string;
  status: SellerApplicationStatus;
  applicant: Readonly<{
    id: string;
    name: string | null;
    phone: string | null;
    isFeedSeller: boolean;
    feedBanned: boolean;
  }>;
  businessName: string;
  crNumber: string | null;
  city: string;
  types: readonly FeedTypeRef[];
  notes: string | null;
  document: SignedFile | null;
  createdAt: Date;
  decidedAt: Date | null;
  decidedBy: NamedUserRef | null;
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
}>;
