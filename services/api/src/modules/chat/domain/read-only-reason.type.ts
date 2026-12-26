/** Why a conversation can't be sent in (chat.md §2.1). */
export type ReadOnlyReason =
  | 'blocked_by_me'
  | 'feed_banned'
  | 'blocked_me'
  | 'counterpart_deactivated'
  | 'context_unavailable';
