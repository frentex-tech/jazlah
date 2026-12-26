import { z } from 'zod';

/** A row of the public listings query: id, sort value (a time, a price or metres) and metres from `near`. */
export const FEED_LISTING_BROWSE_ROW_SCHEMA = z.object({
  id: z.string(),
  sortValue: z.union([z.date(), z.number()]),
  distance: z.number().nullable(),
});
