import type { Page } from '@common/pagination/page.type';
import type { OccasionCustomer } from '../domain/occasion-customer.type';
import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionRequest } from '../domain/occasion-request.type';

/** One page of the admin queue, with the customers of its rows by user id. */
export type AdminOccasionPageView = Readonly<{
  page: Page<OccasionRequest>;
  customers: ReadonlyMap<string, OccasionCustomer>;
  /** The platform vendor's pickup point, for the pickup rows' city; null without a pickup row. */
  pickupPoint: OccasionPickupPoint | null;
  /** The order number of each row with an order, by order id. */
  orderNumbers: ReadonlyMap<string, string>;
}>;
