/** feed.md §2.1 `sellerStatus`, plus `banned` (moderation.md §5.2), which wins over the others. */
export type FeedSellerStatus =
  'none' | 'pending' | 'rejected' | 'approved' | 'banned';
