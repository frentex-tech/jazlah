import type { FeedSellerApplication } from '../domain/feed-seller-application.type';

/** A `feed_seller_applications` row with its types (FEED_SELLER_APPLICATION_INCLUDE), as the mapper needs it. */
export type FeedSellerApplicationRow = Readonly<{
  id: string;
  userId: string;
  businessName: string;
  crNumber: string | null;
  city: string;
  documentMediaId: string | null;
  notes: string | null;
  status: FeedSellerApplication['status'];
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
  createdAt: Date;
  decidedAt: Date | null;
  types: readonly Readonly<{
    type: Readonly<{
      id: string;
      code: string;
      nameAr: string;
      nameEn: string;
      sortOrder: number;
    }>;
  }>[];
}>;
