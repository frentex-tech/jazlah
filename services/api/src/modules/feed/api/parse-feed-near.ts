import { SAUDI_ARABIA_BOUNDS } from '@common/decorators/saudi-arabia-bounds.constants';
import type { FeedLocation } from '../domain/feed-location.type';

const NEAR = /^(-?\d{1,3}(?:\.\d{1,10})?),(-?\d{1,3}(?:\.\d{1,10})?)$/;

/** A `near=lat,lng` query value (feed.md §4.1) inside Saudi Arabia, or null for anything else. */
export function parseFeedNear(text: unknown): FeedLocation | null {
  const match = typeof text === 'string' ? NEAR.exec(text) : null;
  if (match === null) return null;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  const { lat, lng } = SAUDI_ARABIA_BOUNDS;
  return latitude >= lat.min &&
    latitude <= lat.max &&
    longitude >= lng.min &&
    longitude <= lng.max
    ? { latitude, longitude }
    : null;
}
