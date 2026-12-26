import type { FeedRemovalReason } from './feed-removal-reason.type';

/** An admin removal of a post (moderation.md §5.3): what the `removed_*` columns store; `note` as given. */
export type FeedPostRemoval = Readonly<{
  reasonCode: FeedRemovalReason;
  note: string | null;
  actorId: string;
  at: Date;
}>;
