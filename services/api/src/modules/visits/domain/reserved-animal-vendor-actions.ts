import type { ReservedAnimalStatus } from './reserved-animal-status.type';

/** The vendor's `vendorAllowedActions` (animals.md §2.2): `cancel` while `reserved` or `deposit_paid`. */
export function reservedAnimalVendorActions(
  status: ReservedAnimalStatus,
): 'cancel'[] {
  return status === 'reserved' || status === 'deposit_paid' ? ['cancel'] : [];
}
