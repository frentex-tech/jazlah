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

  /** When the store's latest paid payout was made: what it was made of is settled. Null before its first. */
  settledUntil(vendorId: string): Promise<Date | null>;
}
