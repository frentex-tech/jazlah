import type { FeedTypeRef } from './feed-type-ref.type';
import type { NamedUserRef } from './named-user-ref.type';

/**
 * A buy request on the admin screen (contract §5.3): feed.md's §3.5 `FeedBuyRequest`
 * without `location` and `distanceKm`, `requester` replaced by `owner`, and the `removed_*`
 * columns. Moderation adds `openReports`, `reports` and `allowedActions`.
 */
export type AdminFeedBuyRequest = Readonly<{
  id: string;
  type: FeedTypeRef;
  quantity: number;
  unit: string;
  unitWeightKg: number | null;
  budgetHalalasPerUnit: number | null;
  city: string;
  /** A Riyadh day, `yyyy-MM-dd`. */
  neededBy: string | null;
  notes: string | null;
  status: 'open' | 'closed' | 'expired' | 'removed';
  expiresAt: Date;
  responsesCount: number;
  owner: Readonly<{
    id: string;
    name: string | null;
    phone: string | null;
    feedBanned: boolean;
  }>;
  removedAt: Date | null;
  removedReasonCode: string | null;
  removedNote: string | null;
  removedBy: NamedUserRef | null;
  createdAt: Date;
}>;
