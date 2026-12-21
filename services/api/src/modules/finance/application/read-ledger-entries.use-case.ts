import { Inject, Injectable } from '@nestjs/common';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import {
  VENDOR_LEDGER,
  type VendorLedgerRepository,
} from '../domain/ports/vendor-ledger.repository.port';
import {
  VENDOR_PAYOUTS,
  type VendorPayoutsRepository,
} from '../domain/ports/vendor-payouts.repository.port';
import { findFinanceVendor } from './find-finance-vendor';
import { instantRangeOf } from './instant-range-of';
import type { LedgerEntriesFilter } from './ledger-entries-filter.type';
import type { LedgerEntryView } from './ledger-entry-view.type';
import { settledEntries } from './settled-entries';

/** Every entry of a store's ledger within Riyadh days, oldest first, not paged (exports), each `settled` once a paid payout covers it; NOT_FOUND for an unknown store. */
@Injectable()
export class ReadLedgerEntriesUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
    @Inject(VENDOR_PAYOUTS)
    private readonly payouts: Pick<VendorPayoutsRepository, 'settledThrough'>,
  ) {}

  async execute(filter: LedgerEntriesFilter): Promise<LedgerEntryView[]> {
    await findFinanceVendor(this.vendors, filter.vendorId);
    return settledEntries(
      this.payouts,
      filter.vendorId,
      await this.ledger.listAll(
        filter.vendorId,
        instantRangeOf(filter.from, filter.to),
      ),
    );
  }
}
