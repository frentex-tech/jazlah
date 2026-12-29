import type { VisitFarm } from './visit-farm.type';

/** A vendor's visit settings (visits.md §3.5), as stored on the vendor. */
export type VendorVisitConfig = Readonly<{
  vendorId: string;
  visitsEnabled: boolean;
  visitFeeHalalas: number;
  feeCreditAvailable: boolean;
  farm: VisitFarm | null;
  /** The vendor's status: a suspended vendor is never offered. */
  active: boolean;
}>;
