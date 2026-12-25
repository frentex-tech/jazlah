import type { FeedTypeRef } from './feed-type-ref.type';
import type { NamedUserRef } from './named-user-ref.type';

/**
 * A listing on the admin screen (contract §5.3): feed.md's §3.2 `FeedListing` without
 * `location` and `distanceKm`, the seller with `feedBanned` and `phone`, and the
 * `removed_*` columns. Moderation adds `openReports`, `reports` and `allowedActions`.
 */
export type AdminFeedListing = Readonly<{
  id: string;
  type: FeedTypeRef;
  title: string;
  description: string | null;
  quantity: number;
  minOrderQuantity: number | null;
  unit: string;
  unitWeightKg: number | null;
  priceHalalasPerUnit: number;
  pricePerKgHalalas: number | null;
  city: string;
  images: readonly Readonly<{ mediaId: string; url: string }>[];
  deliveryAvailable: boolean;
  deliveryNotes: string | null;
  status: 'active' | 'paused' | 'expired' | 'removed';
  expiresAt: Date;
  seller: Readonly<{
    id: string;
    name: string | null;
    city: string | null;
    sellerSince: Date | null;
    feedBanned: boolean;
    phone: string | null;
  }>;
  removedAt: Date | null;
  removedReasonCode: string | null;
  removedNote: string | null;
  removedBy: NamedUserRef | null;
  createdAt: Date;
  updatedAt: Date;
}>;
