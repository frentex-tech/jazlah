import type { OrderCookingJob } from './order-cooking-job.type';

/**
 * What `ORDER_COOKING_JOBS` reads of an order (contract kitchens.md §5.6): `cookingJob`
 * as the detail shows it (null without a job or while the `kitchens` flag is off), and
 * `hasJob` whatever the flag (only the kitchen marks such an order ready, D-4).
 */
export type OrderCookingRead = Readonly<{
  cookingJob: OrderCookingJob | null;
  hasJob: boolean;
}>;
