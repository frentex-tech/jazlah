import type { FinanceVendor } from '../finance-vendor.type';
import type { FinanceVendors } from '../ports/finance-vendors.port';

/** FinanceVendors in memory (unit tests only): the stores in `vendors`, by id. */
export class InMemoryFinanceVendors implements FinanceVendors {
  readonly vendors = new Map<string, FinanceVendor>();

  byIds(ids: readonly string[]): Promise<ReadonlyMap<string, FinanceVendor>> {
    return Promise.resolve(
      new Map(
        ids.flatMap((id) => {
          const vendor = this.vendors.get(id);
          return vendor === undefined ? [] : [[id, vendor] as const];
        }),
      ),
    );
  }

  suspendedIds(): Promise<string[]> {
    return Promise.resolve(
      [...this.vendors.values()]
        .filter((vendor) => vendor.suspended)
        .map((vendor) => vendor.id),
    );
  }
}
