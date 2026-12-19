import type { StoryStatus } from './story-status.type';

/** An admin's decision on a story: approve or reject a pending one, hide an approved one. */
export type StoryReview = Readonly<{
  status: Exclude<StoryStatus, 'pending'>;
  /** Null unless rejected or hidden. */
  rejectionReason: string | null;
  reviewedBy: string;
  reviewedAt: Date;
  /** Set when approving: from now, for the visibility hours. */
  publishedAt?: Date;
  expiresAt?: Date;
}>;
