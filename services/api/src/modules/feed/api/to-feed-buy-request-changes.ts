import type { FeedBuyRequestFields } from '../domain/feed-buy-request-fields.type';
import type { UpdateFeedBuyRequestDto } from './dto/update-feed-buy-request.dto';

/** A PATCH body as changes: only the fields sent, null kept (it clears an optional field). */
export function toFeedBuyRequestChanges(
  body: UpdateFeedBuyRequestDto,
): Partial<FeedBuyRequestFields> {
  const { location } = body;
  return {
    ...(body.typeId === undefined ? {} : { typeId: body.typeId }),
    ...(body.quantity === undefined ? {} : { quantity: body.quantity }),
    ...(body.unit === undefined ? {} : { unit: body.unit }),
    ...(body.unitWeightKg === undefined
      ? {}
      : { unitWeightKg: body.unitWeightKg }),
    ...(body.budgetHalalasPerUnit === undefined
      ? {}
      : { budgetHalalasPerUnit: body.budgetHalalasPerUnit }),
    ...(body.city === undefined ? {} : { city: body.city }),
    ...(location === undefined
      ? {}
      : {
          location:
            location === null
              ? null
              : { latitude: location.latitude, longitude: location.longitude },
        }),
    ...(body.neededBy === undefined ? {} : { neededBy: body.neededBy }),
    ...(body.notes === undefined ? {} : { notes: body.notes }),
  };
}
