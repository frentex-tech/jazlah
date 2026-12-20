import type { Story as StoryRow } from '@infra/database/generated/prisma/client';
import type { NewStory } from '../domain/new-story.type';
import type { Story } from '../domain/story.type';

/** A `stories` row as a story. */
export function toStory(row: StoryRow): Story {
  return {
    id: row.id,
    authorType: row.authorType,
    userId: row.userId,
    orderId: row.orderId,
    vendorId: row.vendorId,
    mediaId: row.mediaId,
    mediaKind: row.mediaKind,
    mediaDurationMs: row.mediaDurationMs,
    authorName: row.authorName,
    orderNumber: row.orderNumber,
    caption: row.caption,
    link:
      row.linkKind === null || row.linkId === null
        ? null
        : { kind: row.linkKind, id: row.linkId },
    status: row.status,
    publishedAt: row.publishedAt,
    expiresAt: row.expiresAt,
    viewCount: row.viewCount,
    rejectionReason: row.rejectionReason,
    reviewedBy: row.reviewedBy,
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
  };
}

/** The columns of a new story. */
export function toStoryColumns(story: NewStory) {
  const { link, ...rest } = story;
  return { ...rest, linkKind: link?.kind ?? null, linkId: link?.id ?? null };
}
