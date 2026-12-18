export const CHARITY_CUSTOMER_NAMES = Symbol('CHARITY_CUSTOMER_NAMES');

/** Customers' full names for the admin lists. */
export interface CharityCustomerNames {
  /** By user id; null for a customer without a name. */
  namesOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, string | null>>;
}
