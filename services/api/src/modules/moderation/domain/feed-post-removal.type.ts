import type { PostRemovalReason } from './post-removal-reason.type';

/** An admin removal of a post (contract §5.3): the `removed_*` columns. `note` is stored as given (trimmed, empty → null). */
export type FeedPostRemoval = Readonly<{
  reasonCode: PostRemovalReason;
  note: string | null;
  actorId: string;
  at: Date;
}>;
