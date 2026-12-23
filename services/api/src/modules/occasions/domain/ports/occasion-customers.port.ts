import type { OccasionCustomer } from '../occasion-customer.type';

export const OCCASION_CUSTOMERS = Symbol('OCCASION_CUSTOMERS');

/** The customers behind requests, for the admin queue and detail (customers and users modules). */
export interface OccasionCustomers {
  /** The customers whose name or mobile contains `text` (the admin search `q`); empty for none. */
  matching(text: string): Promise<readonly string[]>;
  /** Each of these customers, by user id; an unknown id is answered with no name and no phone. */
  contactsOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, OccasionCustomer>>;
}
