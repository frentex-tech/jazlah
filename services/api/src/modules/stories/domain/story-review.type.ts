import type { StoryStatus } from './story-status.type';

/** An admin's decision on a pending story. */
export type StoryReview = Readonly<{
  status: Exclude<StoryStatus, 'pending'>;
  /** Null unless rejected. */
  rejectionReason: string | null;
  reviewedBy: string;
  reviewedAt: Date;
}>;
