import type { FeedLocation } from './feed-location.type';
import type { FeedTypeRef } from './feed-type-ref.type';
import type { FeedUnit } from './feed-unit.type';
import type { FeedBuyRequestStatus } from './feed-buy-request-status.type';

/** A customer's buy request as stored (feed.md §3.5, §3.7); `status` is the stored one (read it with `buyRequestStatusAt`). */
export interface FeedBuyRequest {
  id: string;
  requesterId: string;
  /** False once the requester's account is disabled or deleted (O-6): the request then reads as unknown to others. */
  requesterActive: boolean;
  type: FeedTypeRef;
  quantity: number;
  unit: FeedUnit;
  /** Only for bale and bag; null otherwise or when not given. */
  unitWeightKg: number | null;
  budgetHalalasPerUnit: number | null;
  city: string;
  /** The exact point, or null when the requester gave none. */
  location: FeedLocation | null;
  /** A Riyadh day, `yyyy-MM-dd`. */
  neededBy: string | null;
  notes: string | null;
  status: FeedBuyRequestStatus;
  expiresAt: Date;
  /** Distinct sellers who responded. */
  responsesCount: number;
  removedReasonCode: string | null;
  removedNote: string | null;
  createdAt: Date;
  updatedAt: Date;
}
