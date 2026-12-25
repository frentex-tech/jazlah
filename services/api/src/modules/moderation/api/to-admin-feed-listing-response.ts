import type { AdminFeedPostItem } from '../application/admin-feed-post-item.type';
import type { AdminFeedListing } from '../domain/admin-feed-listing.type';
import type { AdminFeedListingResponseDto } from './dto/admin-feed-listing-response.dto';

/** A listing on the admin list (contract §5.3): no seller phone, no `removedBy`. */
export function toAdminFeedListingResponse(
  item: AdminFeedPostItem<AdminFeedListing>,
): AdminFeedListingResponseDto {
  const { post: l } = item;
  return {
    id: l.id,
    type: { id: l.type.id, code: l.type.code, name: { ...l.type.name } },
    title: l.title,
    description: l.description,
    quantity: l.quantity,
    minOrderQuantity: l.minOrderQuantity,
    unit: l.unit,
    unitWeightKg: l.unitWeightKg,
    priceHalalasPerUnit: l.priceHalalasPerUnit,
    pricePerKgHalalas: l.pricePerKgHalalas,
    city: l.city,
    images: l.images.map(({ mediaId, url }) => ({ mediaId, url })),
    deliveryAvailable: l.deliveryAvailable,
    deliveryNotes: l.deliveryNotes,
    status: l.status,
    expiresAt: l.expiresAt.toISOString(),
    seller: {
      id: l.seller.id,
      name: l.seller.name,
      city: l.seller.city,
      sellerSince: l.seller.sellerSince?.toISOString() ?? null,
      feedBanned: l.seller.feedBanned,
    },
    openReports: item.openReports,
    removedAt: l.removedAt?.toISOString() ?? null,
    removedReasonCode: l.removedReasonCode,
    removedNote: l.removedNote,
    createdAt: l.createdAt.toISOString(),
    updatedAt: l.updatedAt.toISOString(),
  };
}
