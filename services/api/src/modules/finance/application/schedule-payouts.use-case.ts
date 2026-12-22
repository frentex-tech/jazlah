import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { CalendarDate } from '@common/time/calendar-date.type';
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
import { CapUnpaidPayoutsUseCase } from './cap-unpaid-payouts.use-case';

/**
 * The weekly payouts (FIN-API-2), run every hour. Each run holds the unpaid payouts of
 * suspended stores and releases those of reinstated ones, then keeps every unpaid payout
 * within its store's balance (CapUnpaidPayoutsUseCase, QA M-6). On the payout day
 * (Riyadh), each store gets one payout of its balance as at the end of the week before
 * (entries after the payout day's midnight wait for next week, QA M-7) not yet in an
 * unpaid payout, if positive, settling the days since its previous payout's period (else
 * since its first entry, QA R-M-4) to the day before; `on_hold` while it is suspended. Under the store's account lock, once per store and day, so later runs that
 * day add nothing.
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
    private readonly cap: CapUnpaidPayoutsUseCase,
  ) {}

  async execute(): Promise<void> {
    const suspended = await this.vendors.suspendedIds();
    await this.payouts.syncHolds(suspended);
    for (const vendorId of await this.payouts.unpaidVendorIds()) {
      await this.transactions.run(() => this.cap.execute(vendorId, null));
    }
    const today = RiyadhCalendar.dateOf(this.clock.now());
    const { payoutDay, minPayoutHalalas } = await this.settings.get();
    if (RiyadhCalendar.dayOfWeek(today) !== WEEKDAYS.indexOf(payoutDay)) return;
    for (const vendorId of (await this.ledger.positiveBalances()).keys()) {
      await this.transactions.run(async () => {
        const { balance } = await this.ledger.lockAccount(vendorId);
        const amount = balance
          .subtract(
            await this.ledger.netSince(vendorId, RiyadhCalendar.startOf(today)),
          )
          .subtract(await this.payouts.unpaidTotal(vendorId));
        if (amount.halalas <= 0 || amount.halalas < minPayoutHalalas) return;
        await this.payouts.createIfAbsent({
          vendorId,
          amount,
          status: suspended.includes(vendorId) ? 'on_hold' : 'scheduled',
          periodStart: await this.periodStartOf(vendorId, today),
          periodEnd: RiyadhCalendar.addDays(today, -1),
          scheduledFor: today,
        });
      });
    }
  }

  /** The day after the store's previous payout's period, else the day of its first entry. */
  private async periodStartOf(
    vendorId: string,
    today: CalendarDate,
  ): Promise<CalendarDate> {
    const lastEnd = await this.payouts.lastPeriodEnd(vendorId);
    if (lastEnd !== null) return RiyadhCalendar.addDays(lastEnd, 1);
    const first = await this.ledger.firstEntryAt(vendorId);
    // A positive balance before today has an entry; the fallback only guards the type.
    return first === null
      ? RiyadhCalendar.addDays(today, -1)
      : RiyadhCalendar.dateOf(first);
  }
}
