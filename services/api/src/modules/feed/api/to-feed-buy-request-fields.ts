import type { FeedBuyRequestFields } from '../domain/feed-buy-request-fields.type';
import type { CreateFeedBuyRequestDto } from './dto/create-feed-buy-request.dto';

/** A POST body as buy-request fields: an optional field left out is null. */
export function toFeedBuyRequestFields(
  body: CreateFeedBuyRequestDto,
): FeedBuyRequestFields {
  return {
    typeId: body.typeId,
    quantity: body.quantity,
    unit: body.unit,
    unitWeightKg: body.unitWeightKg ?? null,
    budgetHalalasPerUnit: body.budgetHalalasPerUnit ?? null,
    city: body.city,
    location:
      body.location == null
        ? null
        : {
            latitude: body.location.latitude,
            longitude: body.location.longitude,
          },
    neededBy: body.neededBy ?? null,
    notes: body.notes ?? null,
  };
}
