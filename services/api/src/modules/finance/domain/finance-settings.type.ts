import type { Weekday } from './weekday.type';

/** The finance settings admins edit. */
export type FinanceSettings = Readonly<{
  /** The commission proposed for a new store, in basis points (1200 = 12%); each store keeps its own. */
  defaultCommissionBasisPoints: number;
  /** The Riyadh weekday payouts are made. */
  payoutDay: Weekday;
  /** Minimum balance in halalas to schedule a weekly payout (default 10000 = 100 SAR); balances below roll over. */
  minPayoutHalalas: number;
}>;
