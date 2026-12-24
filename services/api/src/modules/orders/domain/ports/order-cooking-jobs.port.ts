import type { OrderCookingRead } from '../order-cooking-read.type';

export const ORDER_COOKING_JOBS = Symbol('ORDER_COOKING_JOBS');

/**
 * The order detail's `cookingJob` (contract kitchens.md §5.6): null without a job or
 * while the `kitchens` flag is off; `job` only for `staff` (admins and the store), null
 * for the customer; and whether the order has a job, whatever the flag. Bound by the
 * cooking module. Reads only.
 */
export interface OrderCookingJobs {
  jobOf(
    orderId: string,
    audience: 'customer' | 'staff',
  ): Promise<OrderCookingRead>;
}
