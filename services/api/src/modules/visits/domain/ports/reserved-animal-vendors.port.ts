import type { ReservedAnimalVendor } from '../reserved-animal-vendor.type';

export const RESERVED_ANIMAL_VENDORS = Symbol('RESERVED_ANIMAL_VENDORS');

/** The vendors animals belong to (the vendors module). */
export interface ReservedAnimalVendors {
  /** Each vendor by id, whatever its status; unknown ids are left out. */
  vendorsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalVendor>>;
}
