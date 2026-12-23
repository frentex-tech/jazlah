import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OrderCookingJobDetail } from './order-cooking-job-detail.type';

/**
 * The cooking job on an order's detail (KIT-API-2, contract kitchens.md §5.6), as the
 * cooking module reports it through `ORDER_COOKING_JOBS`: the customer's step and steps,
 * and for admins and the store the whole job (`job`, null for the customer).
 */
export type OrderCookingJob = Readonly<{
  /** `preparing`, `at_kitchen`, `cooking`, `ready`, `on_the_way` or `cancelled`. */
  stage: string;
  /** Null while no kitchen has it. */
  kitchenName: LocalizedText | null;
  dueAt: Date;
  /** The five steps in order, each with when it was reached (null until then). */
  stages: readonly Readonly<{ stage: string; at: Date | null }>[];
  job: OrderCookingJobDetail | null;
}>;
