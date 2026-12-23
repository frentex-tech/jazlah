import type { Page } from '@common/pagination/page.type';
import type { OccasionCustomer } from '../domain/occasion-customer.type';
import type { OccasionRequest } from '../domain/occasion-request.type';

/** One page of the admin queue, with the customers of its rows by user id. */
export type AdminOccasionPageView = Readonly<{
  page: Page<OccasionRequest>;
  customers: ReadonlyMap<string, OccasionCustomer>;
}>;
