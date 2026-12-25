import type { FeedListingFields } from '../domain/feed-listing-fields.type';
import type { CreateMyFeedListingDto } from './dto/create-my-feed-listing.dto';

/** The POST body as the fields of a new listing; an optional field left out is null. */
export function toFeedListingFields(
  body: CreateMyFeedListingDto,
): FeedListingFields {
  return {
    typeId: body.typeId,
    title: body.title,
    description: body.description ?? null,
    quantity: body.quantity,
    minOrderQuantity: body.minOrderQuantity ?? null,
    unit: body.unit,
    unitWeightKg: body.unitWeightKg ?? null,
    priceHalalasPerUnit: body.priceHalalasPerUnit,
    city: body.city,
    latitude: body.location.latitude,
    longitude: body.location.longitude,
    imageMediaIds: body.imageMediaIds,
    deliveryAvailable: body.deliveryAvailable,
    deliveryNotes: body.deliveryNotes ?? null,
  };
}
