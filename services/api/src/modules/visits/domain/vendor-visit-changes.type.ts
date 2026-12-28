import type { VisitFarmChange } from './visit-farm-change.type';

/** A change to a vendor's visit fields; a field left out stays as it is. */
export type VendorVisitChanges = Readonly<{
  visitsEnabled?: boolean;
  visitFeeHalalas?: number;
  feeCreditAvailable?: boolean;
  /** Null removes the farm, its instructions too. */
  farm?: VisitFarmChange | null;
}>;
