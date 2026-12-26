import { z } from 'zod';

/** A `ST_Distance(...) AS "distance"` row, in metres. */
export const FEED_LISTING_DISTANCE_ROW_SCHEMA = z.object({
  distance: z.number(),
});
