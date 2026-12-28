import type { ReservedAnimalVendor } from '../reserved-animal-vendor.type';
import type { ReservedAnimalVendors } from '../ports/reserved-animal-vendors.port';

/** ReservedAnimalVendors over fixed vendors (unit tests only). */
export class FixedReservedAnimalVendors implements ReservedAnimalVendors {
  readonly vendors: ReservedAnimalVendor[] = [];

  vendorsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalVendor>> {
    return Promise.resolve(
      new Map(
        this.vendors.filter((v) => ids.includes(v.id)).map((v) => [v.id, v]),
      ),
    );
  }
}
