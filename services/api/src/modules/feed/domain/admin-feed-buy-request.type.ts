import type { FeedNamedUser } from './feed-named-user.type';
import type { FeedTypeRef } from './feed-type-ref.type';
import type { FeedUnit } from './feed-unit.type';

/**
 * A buy request on the admin screen (moderation.md §5.3): feed.md's §3.5 request without
 * `location` and `distanceKm`, the status as of now, `owner` (full name, phone: null
 * once the account is deleted) in place of `requester`, and the `removed_*` columns.
 */
export type AdminFeedBuyRequest = Readonly<{
  id: string;
  type: FeedTypeRef;
  quantity: number;
  unit: FeedUnit;
  unitWeightKg: number | null;
  budgetHalalasPerUnit: number | null;
  city: string;
  /** A Riyadh day, `yyyy-MM-dd`. */
  neededBy: string | null;
  notes: string | null;
  status: 'open' | 'closed' | 'expired' | 'removed';
  expiresAt: Date;
  responsesCount: number;
  // #150: feedBanned goes in `owner`.
  owner: Readonly<{ id: string; name: string | null; phone: string | null }>;
  removedAt: Date | null;
  removedReasonCode: string | null;
  removedNote: string | null;
  removedBy: FeedNamedUser | null;
  createdAt: Date;
}>;
