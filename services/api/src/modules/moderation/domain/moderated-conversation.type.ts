import type { FeedPostRef } from './feed-post-ref.type';
import type { NamedUserRef } from './named-user-ref.type';

/** A conversation as a report and its transcript need it: its two participants (buyer first) and the post it is about (chat.md §4). */
export type ModeratedConversation = Readonly<{
  id: string;
  participants: readonly [NamedUserRef, NamedUserRef];
  context: FeedPostRef;
}>;
