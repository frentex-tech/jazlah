import { Inject, Injectable } from '@nestjs/common';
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

/** Every payout kept by the filter (period's last day within `from`–`to`), oldest period first, not paged (exports). */
@Injectable()
export class ReadPayoutsUseCase {
  constructor(
    @Inject(VENDOR_PAYOUTS) private readonly payouts: VendorPayoutsRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
    @Inject(FINANCE_STAFF) private readonly staff: FinanceStaff,
  ) {}

  async execute(filter: PayoutFilter): Promise<PayoutView[]> {
    return viewPayouts(
      await this.payouts.listAll(filter),
      this.vendors,
      this.staff,
    );
  }
}
