import type { Story as StoryRow } from '@infra/database/generated/prisma/client';
import type { Story } from '../domain/story.type';

/** A `stories` row as a story. */
export function toStory(row: StoryRow): Story {
  return {
    id: row.id,
    userId: row.userId,
    orderId: row.orderId,
    vendorId: row.vendorId,
    mediaId: row.mediaId,
    mediaKind: row.mediaKind,
    authorName: row.authorName,
    orderNumber: row.orderNumber,
    caption: row.caption,
    status: row.status,
    rejectionReason: row.rejectionReason,
    reviewedBy: row.reviewedBy,
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
  };
}
