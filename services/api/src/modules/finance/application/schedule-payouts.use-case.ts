import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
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
import {
  VENDOR_PAYOUTS,
  type VendorPayoutsRepository,
} from '../domain/ports/vendor-payouts.repository.port';

/**
 * The weekly payouts (FIN-API-2), run every hour. Each run holds the unpaid payouts of
 * suspended stores and releases those of reinstated ones. On the payout day (Riyadh),
 * each store gets one payout of its balance not yet in an unpaid payout, if positive,
 * settling the seven days before; `on_hold` while it is suspended. Under the store's
 * account lock, once per store and day, so later runs that day add nothing.
 */
@Injectable()
export class SchedulePayoutsUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(VENDOR_PAYOUTS) private readonly payouts: VendorPayoutsRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
    @Inject(FINANCE_SETTINGS)
    private readonly settings: FinanceSettingsRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(): Promise<void> {
    const suspended = await this.vendors.suspendedIds();
    await this.payouts.syncHolds(suspended);
    const today = RiyadhCalendar.dateOf(this.clock.now());
    const { payoutDay } = await this.settings.get();
    if (RiyadhCalendar.dayOfWeek(today) !== WEEKDAYS.indexOf(payoutDay)) return;
    for (const vendorId of (await this.ledger.positiveBalances()).keys()) {
      await this.transactions.run(async () => {
        const { balance } = await this.ledger.lockAccount(vendorId);
        const amount = balance.subtract(
          await this.payouts.unpaidTotal(vendorId),
        );
        if (amount.halalas <= 0) return;
        await this.payouts.createIfAbsent({
          vendorId,
          amount,
          status: suspended.includes(vendorId) ? 'on_hold' : 'scheduled',
          periodStart: RiyadhCalendar.addDays(today, -7),
          periodEnd: RiyadhCalendar.addDays(today, -1),
          scheduledFor: today,
        });
      });
    }
  }
}
