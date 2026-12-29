import type { ReservedAnimalCustomer } from '../reserved-animal-customer.type';
import type { ReservedAnimalCustomers } from '../ports/reserved-animal-customers.port';

/** ReservedAnimalCustomers over fixed customers (unit tests only); an unknown id has no name and no phone. */
export class FixedReservedAnimalCustomers implements ReservedAnimalCustomers {
  readonly customers: ReservedAnimalCustomer[] = [];

  customersOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalCustomer>> {
    return Promise.resolve(
      new Map(
        userIds.map((id) => [
          id,
          this.customers.find((c) => c.id === id) ?? {
            id,
            name: null,
            phone: null,
          },
        ]),
      ),
    );
  }
}
