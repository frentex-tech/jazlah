import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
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

/** One page of a store's ledger, newest first, within Riyadh days; NOT_FOUND for an unknown store. */
@Injectable()
export class ListLedgerEntriesUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
  ) {}

  async execute(
    filter: LedgerEntriesFilter,
    page: PageRequest,
  ): Promise<Page<LedgerEntry>> {
    await findFinanceVendor(this.vendors, filter.vendorId);
    return this.ledger.list(
      filter.vendorId,
      instantRangeOf(filter.from, filter.to),
      page,
    );
  }
}
