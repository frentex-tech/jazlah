import type { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewPayout } from '../new-payout.type';
import type { Payout } from '../payout.type';
import type { PayoutFilter } from '../payout-filter.type';
import type { PayoutTransfer } from '../payout-transfer.type';

export const VENDOR_PAYOUTS = Symbol('VENDOR_PAYOUTS');

/** The stores' payouts (table `vendor_payouts`). */
export interface VendorPayoutsRepository {
  /** Makes the payout unless the store has one on that payout day; whether it made it. */
  createIfAbsent(payout: NewPayout): Promise<boolean>;

  /** The store's scheduled and held payouts summed. */
  unpaidTotal(vendorId: string): Promise<Money>;

  /** The store's scheduled and held payouts, oldest payout day first. */
  unpaid(vendorId: string): Promise<Payout[]>;

  /** Every store with a scheduled or held payout. */
  unpaidVendorIds(): Promise<string[]>;

  /** Lowers an unpaid payout to `amount` (above zero); false when it is paid or gone. */
  lowerAmount(id: string, amount: Money): Promise<boolean>;

  /** Removes an unpaid payout the balance no longer covers at all; false when it is paid or gone. */
  removeUnpaid(id: string): Promise<boolean>;

  /** Whether the store has a payout (in any status) made on that Riyadh payout day. */
  existsOn(vendorId: string, scheduledFor: string): Promise<boolean>;

  /** Every store's scheduled payouts (awaiting approval; held ones excluded). */
  countScheduled(): Promise<number>;

  /** The store's earliest scheduled payout; null for none. */
  nextScheduled(vendorId: string): Promise<Payout | null>;

  find(id: string): Promise<Payout | null>;

  /** Records the transfer on a scheduled payout (a conditional update); null when it is not scheduled. */
  markPaid(id: string, transfer: PayoutTransfer): Promise<Payout | null>;

  /** Holds the scheduled payouts of these stores and releases the held payouts of every other. */
  syncHolds(suspendedVendorIds: readonly string[]): Promise<void>;

  /** One page kept by the filter, newest first. */
  list(filter: PayoutFilter, page: PageRequest): Promise<Page<Payout>>;

  /** Every payout kept by the filter, oldest period first (exports). */
  listAll(filter: PayoutFilter): Promise<Payout[]>;

  /** The last Riyadh day of the store's latest paid payout's period: entries before the next day are settled (QA R-M-3). Null before its first. */
  settledThrough(vendorId: string): Promise<string | null>;

  /** The last Riyadh day of the store's latest payout's period, in any status: where its next period starts from (QA R-M-4). Null before its first. */
  lastPeriodEnd(vendorId: string): Promise<string | null>;
}
