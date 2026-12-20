import type { StoryAuthorType } from './story-author-type.type';
import type { StoryLink } from './story-link.type';
import type { StoryMediaKind } from './story-media-kind.type';
import type { StoryStatus } from './story-status.type';

/** A story as saved. */
export type Story = Readonly<{
  id: string;
  authorType: StoryAuthorType;
  /** Who posted it: the customer, the vendor's staff member or the admin. */
  userId: string;
  /** Null for a vendor's or Jazlah's story, and for a demo story of the seed. */
  orderId: string | null;
  vendorId: string;
  mediaId: string;
  mediaKind: StoryMediaKind;
  /** The customer's first name as on the order, or the store's name, when posted. */
  authorName: string;
  /** Null exactly when `orderId` is. */
  orderNumber: string | null;
  caption: string | null;
  /** Null for a photo. */
  mediaDurationMs: number | null;
  /** Null for none. */
  link: StoryLink | null;
  status: StoryStatus;
  /** Null until approved. */
  publishedAt: Date | null;
  /** Null exactly when `publishedAt` is. */
  expiresAt: Date | null;
  viewCount: number;
  /** Null unless rejected or hidden. */
  rejectionReason: string | null;
  /** Null while pending, and when the reviewing admin's account is gone. */
  reviewedBy: string | null;
  /** Null while pending. */
  reviewedAt: Date | null;
  createdAt: Date;
}>;
