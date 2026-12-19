import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { WEEKDAYS } from '../domain/weekdays.constants';
import {
  FINANCE_SETTINGS,
  type FinanceSettingsRepository,
} from '../domain/ports/finance-settings.repository.port';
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
import { previousRangeOf } from './previous-range-of';
import type { VendorEarnings } from './vendor-earnings.type';

/**
 * The store's earnings in Riyadh days `from` to `to` against the days before, its
 * balance now and the next payout: the positive balance on the next payout day (today
 * included), none while the store is suspended.
 */
@Injectable()
export class GetVendorEarningsUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
    @Inject(FINANCE_SETTINGS)
    private readonly settings: FinanceSettingsRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    vendorId: string,
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<VendorEarnings> {
    const vendor = await findFinanceVendor(this.vendors, vendorId);
    const { payoutDay } = await this.settings.get();
    const balance = await this.ledger.balanceOf(vendorId);
    const today = RiyadhCalendar.dateOf(this.clock.now());
    const daysUntil =
      (WEEKDAYS.indexOf(payoutDay) - RiyadhCalendar.dayOfWeek(today) + 7) % 7;
    return {
      balance,
      commissionBasisPoints: vendor.commissionBasisPoints,
      current: await this.ledger.totals(instantRangeOf(from, to), vendorId),
      previous: await this.ledger.totals(previousRangeOf(from, to), vendorId),
      nextPayout:
        vendor.suspended || balance.halalas <= 0
          ? null
          : { date: RiyadhCalendar.addDays(today, daysUntil), amount: balance },
      payoutAccount:
        vendor.ibanLast4 === null || vendor.accountHolderName === null
          ? null
          : {
              accountName: vendor.accountHolderName,
              ibanLast4: vendor.ibanLast4,
            },
      payoutDay,
    };
  }
}
