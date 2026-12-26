import type { FeedListingFields } from '../domain/feed-listing-fields.type';
import type { UpdateMyFeedListingDto } from './dto/update-my-feed-listing.dto';

/** The PATCH body as changes: only the fields sent (null clears an optional one). */
export function toFeedListingChanges(
  body: UpdateMyFeedListingDto,
): Partial<FeedListingFields> {
  const { location, ...rest } = body;
  const changes: Partial<FeedListingFields> = {
    ...rest,
    ...(location === undefined
      ? {}
      : { latitude: location.latitude, longitude: location.longitude }),
  };
  for (const key of Object.keys(changes) as (keyof FeedListingFields)[]) {
    if (changes[key] === undefined) delete changes[key];
  }
  return changes;
}
