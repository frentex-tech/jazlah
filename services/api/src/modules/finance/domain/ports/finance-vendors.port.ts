import type { FinanceVendor } from '../finance-vendor.type';

export const FINANCE_VENDORS = Symbol('FINANCE_VENDORS');

/** What finance reads of stores (vendors' `VendorDirectory`). */
export interface FinanceVendors {
  /** The stores with these ids, whatever their status; unknown ids are left out. */
  byIds(ids: readonly string[]): Promise<ReadonlyMap<string, FinanceVendor>>;

  /** The ids of the suspended stores. */
  suspendedIds(): Promise<string[]>;
}
