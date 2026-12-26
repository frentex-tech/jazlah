import { z } from 'zod';

/** A row of the public board query: the id and its metres from `near` (null without `near` or a location). */
export const FEED_BUY_REQUEST_BOARD_ROW_SCHEMA = z.object({
  id: z.string(),
  distance: z.number().nullable(),
});
