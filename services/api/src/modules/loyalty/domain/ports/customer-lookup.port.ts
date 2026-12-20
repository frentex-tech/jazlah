export const CUSTOMER_LOOKUP = Symbol('CUSTOMER_LOOKUP');

/** Whether a customer (not a staff or vendor account) exists, for the admin's customer routes. */
export interface CustomerLookup {
  exists(userId: string): Promise<boolean>;
}
