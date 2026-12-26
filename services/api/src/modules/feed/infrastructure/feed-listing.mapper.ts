import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedListing } from '../domain/feed-listing.type';
import type { FeedListingRow } from './feed-listing-row.type';
import type { FeedListingSellerRow } from './feed-listing-seller-row.type';

/** Rows of `feed_listings` (with FEED_LISTING_INCLUDE) and the seller's application to FeedListing. */
export const FeedListingMapper = {
  toListing(
    row: FeedListingRow,
    seller: FeedListingSellerRow | undefined,
  ): FeedListing {
    if (seller === undefined || seller.decidedAt === null) {
      // Approval is the only way to become a seller, so this is a broken row, not a state.
      throw new AppError(ErrorCode.INTERNAL_ERROR, {
        cause: new Error(
          `feed seller ${row.sellerId} has no approved application`,
        ),
      });
    }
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
        banned: row.seller.feedBanned,
        name: seller.businessName,
        city: seller.city,
        sellerSince: seller.decidedAt,
      },
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  },
};
