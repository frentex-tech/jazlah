import type { ReservedAnimalCustomer } from '../reserved-animal-customer.type';

export const RESERVED_ANIMAL_CUSTOMERS = Symbol('RESERVED_ANIMAL_CUSTOMERS');

/** The customers animals are reserved for (the users and customers modules). */
export interface ReservedAnimalCustomers {
  /** Each customer by user id; an unknown id is answered with no name and no phone. */
  customersOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalCustomer>>;
}
