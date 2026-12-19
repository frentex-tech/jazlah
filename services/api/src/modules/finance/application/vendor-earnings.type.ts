import type { Money } from '@common/money/money';
import type { CalendarDate } from '@common/time/calendar-date.type';
import type { LedgerTotals } from '../domain/ledger-totals.type';
import type { Weekday } from '../domain/weekday.type';

/** The store's earnings screen. */
export type VendorEarnings = Readonly<{
  balance: Money;
  commissionBasisPoints: number;
  current: LedgerTotals;
  previous: LedgerTotals;
  /** Null while nothing is due or the store is suspended. */
  nextPayout: Readonly<{ date: CalendarDate; amount: Money }> | null;
  /** Null until the store gave bank details. */
  payoutAccount: Readonly<{ accountName: string; ibanLast4: string }> | null;
  payoutDay: Weekday;
}>;
