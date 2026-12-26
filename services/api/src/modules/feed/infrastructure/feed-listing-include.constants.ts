/** What a listing row is read with: its type, its gallery in the seller's order, and whether the seller's account is still on and not feed-banned (O-6, moderation.md K-11). */
export const FEED_LISTING_INCLUDE = {
  type: true,
  seller: { select: { disabledAt: true, deletedAt: true, feedBanned: true } },
  images: { orderBy: { position: 'asc' } },
} as const;
