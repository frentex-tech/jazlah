import type { OccasionCustomer } from '../occasion-customer.type';
import type { OccasionCustomers } from '../ports/occasion-customers.port';

/** OccasionCustomers over a fixed list (unit tests only); `matching` looks for the text in the name or the phone. */
export class FixedOccasionCustomers implements OccasionCustomers {
  constructor(
    readonly customers: readonly OccasionCustomer[] = [
      { id: 'customer-1', name: 'خالد', phone: '+966500000001' },
    ],
  ) {}

  matching(text: string): Promise<readonly string[]> {
    return Promise.resolve(
      this.customers
        .filter(
          (c) =>
            (c.name?.includes(text) ?? false) ||
            (c.phone?.includes(text) ?? false),
        )
        .map((c) => c.id),
    );
  }

  contactsOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, OccasionCustomer>> {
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
