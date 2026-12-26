import type { FeedListingView } from '../application/feed-listing-view.type';
import type { FeedListingResponseDto } from './dto/feed-listing-response.dto';

/** D-5: a public point to 2 decimals (about 1 km). */
function rounded(degrees: number): number {
  return Math.round(degrees * 100) / 100;
}

/** A listing view as FeedListingResponseDto: the location rounded (D-5) unless `exact` (the owner). */
export function toFeedListingResponse(
  view: FeedListingView,
  exact = false,
): FeedListingResponseDto {
  const { listing } = view;
  return {
    id: listing.id,
    type: {
      id: listing.type.id,
      code: listing.type.code,
      name: listing.type.name,
    },
    title: listing.title,
    description: listing.description,
    quantity: listing.quantity,
    minOrderQuantity: listing.minOrderQuantity,
    unit: listing.unit,
    unitWeightKg: listing.unitWeightKg,
    priceHalalasPerUnit: listing.priceHalalasPerUnit,
    pricePerKgHalalas: view.pricePerKgHalalas,
    city: listing.city,
    location: exact
      ? { latitude: listing.latitude, longitude: listing.longitude }
      : {
          latitude: rounded(listing.latitude),
          longitude: rounded(listing.longitude),
        },
    distanceKm: exact ? null : view.distanceKm,
    images: view.images.map(({ mediaId, url }) => ({ mediaId, url })),
    deliveryAvailable: listing.deliveryAvailable,
    deliveryNotes: listing.deliveryNotes,
    status: view.status,
    expiresAt: listing.expiresAt.toISOString(),
    seller: {
      id: listing.sellerId,
      name: listing.seller.name,
      city: listing.seller.city,
      sellerSince: listing.seller.sellerSince?.toISOString() ?? null,
    },
    createdAt: listing.createdAt.toISOString(),
    updatedAt: listing.updatedAt.toISOString(),
  };
}
