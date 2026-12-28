import { Inject, Injectable } from '@nestjs/common';
import { VendorDirectory } from '@modules/vendors';
import type { ReservedAnimalVendor } from '../domain/reserved-animal-vendor.type';
import type { ReservedAnimalVendors } from '../domain/ports/reserved-animal-vendors.port';

/** `ReservedAnimalVendors` on `VendorDirectory`: names whatever the status, and the platform vendor's id. */
@Injectable()
export class VendorDirectoryReservedAnimalVendors implements ReservedAnimalVendors {
  constructor(
    @Inject(VendorDirectory)
    private readonly vendors: Pick<
      VendorDirectory,
      'namesOf' | 'platformVendorId'
    >,
  ) {}

  async vendorsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalVendor>> {
    if (ids.length === 0) return new Map();
    const [names, platformId] = await Promise.all([
      this.vendors.namesOf(ids),
      this.vendors.platformVendorId(),
    ]);
    return new Map(
      [...names].map(([id, name]) => [
        id,
        { id, name, isPlatform: id === platformId },
      ]),
    );
  }
}
