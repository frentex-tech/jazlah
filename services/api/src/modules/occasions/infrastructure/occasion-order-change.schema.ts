import { z } from 'zod';

/** The order-events job's payload (`OccasionOrderChange`), checked as it comes off the queue. */
export const OCCASION_ORDER_CHANGE_SCHEMA = z.object({
  orderId: z.uuid(),
  from: z.string(),
  to: z.enum(['cancelled', 'delivered', 'collected']),
  actorType: z.string(),
});
