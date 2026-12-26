import type { FeedSellerApplication } from '../domain/feed-seller-application.type';
import type { FeedSellerApplicationRow } from './feed-seller-application-row.type';

/** `feed_seller_applications` rows (with FEED_SELLER_APPLICATION_INCLUDE) as applications, the types by `sortOrder` then the AR name. */
export const FeedSellerApplicationMapper = {
  toApplication(row: FeedSellerApplicationRow): FeedSellerApplication {
    return {
      id: row.id,
      userId: row.userId,
      businessName: row.businessName,
      crNumber: row.crNumber,
      city: row.city,
      types: row.types
        .map(({ type }) => type)
        .sort(
          (a, b) =>
            a.sortOrder - b.sortOrder || a.nameAr.localeCompare(b.nameAr, 'ar'),
        )
        .map((type) => ({
          id: type.id,
          code: type.code,
          name: { ar: type.nameAr, en: type.nameEn },
        })),
      documentMediaId: row.documentMediaId,
      notes: row.notes,
      status: row.status,
      rejectionReasonCode: row.rejectionReasonCode,
      rejectionNote: row.rejectionNote,
      createdAt: row.createdAt,
      decidedAt: row.decidedAt,
    };
  },
};
