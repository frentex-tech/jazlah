import type { CustomerLookup } from '../ports/customer-lookup.port';

/** CustomerLookup over a fixed set of ids (unit tests only). */
export class InMemoryCustomerLookup implements CustomerLookup {
  constructor(private readonly ids: readonly string[]) {}

  exists(userId: string): Promise<boolean> {
    return Promise.resolve(this.ids.includes(userId));
  }
}
