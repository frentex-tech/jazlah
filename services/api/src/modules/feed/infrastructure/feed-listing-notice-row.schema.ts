import { z } from 'zod';

/** A listing returned by the expiry and expiring-soon updates. */
export const FEED_LISTING_NOTICE_ROW_SCHEMA = z.object({
  listingId: z.string(),
  sellerId: z.string(),
  title: z.string(),
  expiresAt: z.date(),
  previous: z.string().optional(),
});
