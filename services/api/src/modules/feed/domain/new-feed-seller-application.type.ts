/** What a customer sends to apply as a seller (feed.md §4.3), already validated. */
export interface NewFeedSellerApplication {
  userId: string;
  businessName: string;
  crNumber: string | null;
  city: string;
  /** Unique, 1 to 10. */
  typeIds: readonly string[];
  documentMediaId: string | null;
  notes: string | null;
}
