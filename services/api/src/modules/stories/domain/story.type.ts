import type { StoryMediaKind } from './story-media-kind.type';
import type { StoryStatus } from './story-status.type';

/** A story as saved. */
export type Story = Readonly<{
  id: string;
  userId: string;
  /** Null only for a demo story the development seed made. */
  orderId: string | null;
  vendorId: string;
  mediaId: string;
  mediaKind: StoryMediaKind;
  /** The customer's first name as on the order when posted. */
  authorName: string;
  /** Null exactly when `orderId` is. */
  orderNumber: string | null;
  caption: string | null;
  status: StoryStatus;
  /** Null unless rejected. */
  rejectionReason: string | null;
  /** Null while pending, and when the reviewing admin's account is gone. */
  reviewedBy: string | null;
  /** Null while pending. */
  reviewedAt: Date | null;
  createdAt: Date;
}>;
