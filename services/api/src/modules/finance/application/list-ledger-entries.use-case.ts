import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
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

/** One page of a store's ledger, newest first, within Riyadh days, each `settled` once a paid payout covers it; NOT_FOUND for an unknown store. */
@Injectable()
export class ListLedgerEntriesUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
    @Inject(VENDOR_PAYOUTS)
    private readonly payouts: Pick<VendorPayoutsRepository, 'settledThrough'>,
  ) {}

  async execute(
    filter: LedgerEntriesFilter,
    page: PageRequest,
  ): Promise<Page<LedgerEntryView>> {
    await findFinanceVendor(this.vendors, filter.vendorId);
    const found = await this.ledger.list(
      filter.vendorId,
      instantRangeOf(filter.from, filter.to),
      page,
    );
    return {
      items: await settledEntries(this.payouts, filter.vendorId, found.items),
      nextCursor: found.nextCursor,
    };
  }
}
