import type { FeedListing } from '../domain/feed-listing.type';
import type { FeedListingRow } from './feed-listing-row.type';
import type { FeedListingSellerRow } from './feed-listing-seller-row.type';

/** Rows of `feed_listings` (with FEED_LISTING_INCLUDE) and the seller's application to FeedListing. */
export const FeedListingMapper = {
  toListing(
    row: FeedListingRow,
    seller: FeedListingSellerRow | undefined,
  ): FeedListing {
    return {
      id: row.id,
      sellerId: row.sellerId,
      type: {
        id: row.type.id,
        code: row.type.code,
        name: { ar: row.type.nameAr, en: row.type.nameEn },
        isHidden: row.type.isHidden,
      },
      title: row.title,
      description: row.description,
      quantity: row.quantity,
      minOrderQuantity: row.minOrderQuantity,
      unit: row.unit,
      unitWeightKg: row.unitWeightKg,
      priceHalalasPerUnit: row.priceHalalasPerUnit,
      city: row.city,
      latitude: row.latitude,
      longitude: row.longitude,
      imageMediaIds: row.images.map((image) => image.mediaId),
      deliveryAvailable: row.deliveryAvailable,
      deliveryNotes: row.deliveryNotes,
      status: row.status,
      expiresAt: row.expiresAt,
      viewsCount: row.viewsCount,
      removedReasonCode: row.removedReasonCode,
      removedNote: row.removedNote,
      seller: {
        // A feed-banned seller's listings leave the feed as a disabled one's do (moderation.md K-11).
        active:
          row.seller.disabledAt === null &&
          row.seller.deletedAt === null &&
          !row.seller.feedBanned,
        name: seller?.businessName ?? null,
        city: seller?.city ?? null,
        sellerSince: seller?.decidedAt ?? null,
      },
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  },
};
