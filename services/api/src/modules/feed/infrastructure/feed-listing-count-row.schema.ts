import { z } from 'zod';

/** A `count(*)::int AS "count"` row. */
export const FEED_LISTING_COUNT_ROW_SCHEMA = z.object({ count: z.number() });
