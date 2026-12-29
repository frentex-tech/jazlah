import { z } from 'zod';

/** The animal order-events job's payload (`AnimalOrderChange`), checked as it comes off the queue. */
export const ANIMAL_ORDER_CHANGE_SCHEMA = z.object({
  orderId: z.uuid(),
  to: z.enum(['preparing', 'delivered', 'collected', 'cancelled', 'returned']),
});
