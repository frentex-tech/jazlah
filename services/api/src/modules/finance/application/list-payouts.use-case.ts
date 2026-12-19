import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { PayoutFilter } from '../domain/payout-filter.type';
import {
  FINANCE_STAFF,
  type FinanceStaff,
} from '../domain/ports/finance-staff.port';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import {
  VENDOR_PAYOUTS,
  type VendorPayoutsRepository,
} from '../domain/ports/vendor-payouts.repository.port';
import type { PayoutView } from './payout-view.type';
import { viewPayouts } from './view-payouts';

/** One page of payouts, newest first, kept by the filter (an admin's, or one store's). */
@Injectable()
export class ListPayoutsUseCase {
  constructor(
    @Inject(VENDOR_PAYOUTS) private readonly payouts: VendorPayoutsRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
    @Inject(FINANCE_STAFF) private readonly staff: FinanceStaff,
  ) {}

  async execute(
    filter: PayoutFilter,
    page: PageRequest,
  ): Promise<Page<PayoutView>> {
    const found = await this.payouts.list(filter, page);
    return {
      items: await viewPayouts(found.items, this.vendors, this.staff),
      nextCursor: found.nextCursor,
    };
  }
}
