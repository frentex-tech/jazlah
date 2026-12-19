import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import type { CalendarDate } from '@common/time/calendar-date.type';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import {
  VENDOR_LEDGER,
  type VendorLedgerRepository,
} from '../domain/ports/vendor-ledger.repository.port';
import type { FinanceSummary } from './finance-summary.type';
import { instantRangeOf } from './instant-range-of';
import { previousRangeOf } from './previous-range-of';

/** The admin finance cards: every store's sales and commission in Riyadh days `from` to `to` and the days before, and the positive balances now, active and on hold. */
@Injectable()
export class GetFinanceSummaryUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
  ) {}

  async execute(from: CalendarDate, to: CalendarDate): Promise<FinanceSummary> {
    const current = await this.ledger.totals(instantRangeOf(from, to), null);
    const previous = await this.ledger.totals(previousRangeOf(from, to), null);
    const suspended = new Set(await this.vendors.suspendedIds());
    const balances = [...(await this.ledger.positiveBalances())];
    const sumOf = (held: boolean) =>
      Money.sum(
        balances
          .filter(([vendorId]) => suspended.has(vendorId) === held)
          .map(([, balance]) => balance),
      );
    return {
      sales: current.sales,
      commission: current.commission,
      previousSales: previous.sales,
      previousCommission: previous.commission,
      vendorDues: sumOf(false),
      onHold: sumOf(true),
    };
  }
}
