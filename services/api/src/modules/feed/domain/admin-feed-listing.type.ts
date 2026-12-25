import type { FeedNamedUser } from './feed-named-user.type';
import type { FeedTypeRef } from './feed-type-ref.type';
import type { FeedUnit } from './feed-unit.type';

/**
 * A listing on the admin screen (moderation.md §5.3): feed.md's §3.2 listing without
 * `location` and `distanceKm`, the status as of now, the seller with `phone`, and the
 * `removed_*` columns. The seller's name and city are null only when no approved
 * application is left; the phone is null once the account is deleted.
 */
export type AdminFeedListing = Readonly<{
  id: string;
  type: FeedTypeRef;
  title: string;
  description: string | null;
  quantity: number;
  minOrderQuantity: number | null;
  unit: FeedUnit;
  unitWeightKg: number | null;
  priceHalalasPerUnit: number;
  pricePerKgHalalas: number | null;
  city: string;
  images: readonly Readonly<{ mediaId: string; url: string }>[];
  deliveryAvailable: boolean;
  deliveryNotes: string | null;
  status: 'active' | 'paused' | 'expired' | 'removed';
  expiresAt: Date;
  // #150: feedBanned goes in `seller`.
  seller: Readonly<{
    id: string;
    name: string | null;
    city: string | null;
    sellerSince: Date | null;
    phone: string | null;
  }>;
  removedAt: Date | null;
  removedReasonCode: string | null;
  removedNote: string | null;
  removedBy: FeedNamedUser | null;
  createdAt: Date;
  updatedAt: Date;
}>;
