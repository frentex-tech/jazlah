import { Inject, Injectable } from '@nestjs/common';
import type { LedgerEntry } from '../domain/ledger-entry.type';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import {
  VENDOR_LEDGER,
  type VendorLedgerRepository,
} from '../domain/ports/vendor-ledger.repository.port';
import { findFinanceVendor } from './find-finance-vendor';
import { instantRangeOf } from './instant-range-of';
import type { LedgerEntriesFilter } from './ledger-entries-filter.type';

/** Every entry of a store's ledger within Riyadh days, oldest first, not paged (exports); NOT_FOUND for an unknown store. */
@Injectable()
export class ReadLedgerEntriesUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
  ) {}

  async execute(filter: LedgerEntriesFilter): Promise<LedgerEntry[]> {
    await findFinanceVendor(this.vendors, filter.vendorId);
    return this.ledger.listAll(
      filter.vendorId,
      instantRangeOf(filter.from, filter.to),
    );
  }
}
