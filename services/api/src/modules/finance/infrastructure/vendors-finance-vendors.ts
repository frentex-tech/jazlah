import { Injectable } from '@nestjs/common';
import { VendorDirectory } from '@modules/vendors';
import type { FinanceVendor } from '../domain/finance-vendor.type';
import type { FinanceVendors } from '../domain/ports/finance-vendors.port';

/** `FinanceVendors` on vendors' `VendorDirectory`. */
@Injectable()
export class VendorsFinanceVendors implements FinanceVendors {
  constructor(private readonly directory: VendorDirectory) {}

  byIds(ids: readonly string[]): Promise<ReadonlyMap<string, FinanceVendor>> {
    return this.directory.payoutFactsOf(ids);
  }

  suspendedIds(): Promise<string[]> {
    return this.directory.suspendedIds();
  }
}
