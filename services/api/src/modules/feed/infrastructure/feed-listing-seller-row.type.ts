/** A seller's latest approved application, as a listing shows the seller (feed.md §3.2). */
export type FeedListingSellerRow = Readonly<{
  userId: string;
  businessName: string;
  city: string;
  decidedAt: Date | null;
}>;
