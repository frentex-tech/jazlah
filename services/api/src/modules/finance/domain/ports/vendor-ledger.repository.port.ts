import type { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { BalanceFilter } from '../balance-filter.type';
import type { InstantRange } from '../instant-range.type';
import type { LedgerEntry } from '../ledger-entry.type';
import type { LedgerTotals } from '../ledger-totals.type';
import type { LockedAccount } from '../locked-account.type';
import type { NewLedgerEntry } from '../new-ledger-entry.type';
import type { SaleAmounts } from '../sale-amounts.type';
import type { SalesRow } from '../sales-row.type';
import type { VendorBalance } from '../vendor-balance.type';

export const VENDOR_LEDGER = Symbol('VENDOR_LEDGER');

/**
 * The stores' accounts and their insert-only ledger (tables `vendor_accounts`,
 * `vendor_ledger_entries`). An account's balance is a cache of the sum of its entries,
 * moved only by `append` under the account's row lock; nothing updates or deletes an entry.
 */
export interface VendorLedgerRepository {
  /** The store's account, made if missing, with its row locked (`SELECT … FOR UPDATE`). Call inside a transaction. */
  lockAccount(vendorId: string): Promise<LockedAccount>;

  /** The entry recorded for this cause; null for none. */
  findByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<LedgerEntry | null>;

  /** Adds the entry and sets the balance to `balanceAfter`. Call after `lockAccount`, in its transaction. */
  append(
    account: LockedAccount,
    entry: NewLedgerEntry,
    balanceAfter: Money,
  ): Promise<LedgerEntry>;

  /** The sales and commission still recorded for an order: its sale plus its refunds, signed as entries. */
  orderAmounts(orderId: string): Promise<SaleAmounts>;

  /** The store's balance now; zero before its first entry. */
  balanceOf(vendorId: string): Promise<Money>;

  /** One page of the store's entries in the range, newest first. */
  list(
    vendorId: string,
    range: InstantRange,
    page: PageRequest,
  ): Promise<Page<LedgerEntry>>;

  /** Every entry of the store in the range, oldest first (exports). */
  listAll(vendorId: string, range: InstantRange): Promise<LedgerEntry[]>;

  /** Sales, commission and orders of sale and refund entries in the range; of one store, or every store for null. */
  totals(range: InstantRange, vendorId: string | null): Promise<LedgerTotals>;

  /** One page of accounts kept by the filter, newest account first, with their totals so far. */
  balances(
    filter: BalanceFilter,
    page: PageRequest,
  ): Promise<Page<VendorBalance>>;

  /** The net of the store's entries other than payouts recorded at or after `since`: what arrived after a payout's period. */
  netSince(vendorId: string, since: Date): Promise<Money>;

  /** When the store's first entry other than a payout was recorded; null for none. */
  firstEntryAt(vendorId: string): Promise<Date | null>;

  /** Each store whose balance is above zero now, with that balance. */
  positiveBalances(): Promise<ReadonlyMap<string, Money>>;

  /** Sale and refund entries in the range per whole day from its start (`key` the day index, from 0). */
  salesByDay(range: InstantRange): Promise<SalesRow[]>;

  /** Sale and refund entries in the range per store (`key` the store id). */
  salesByVendor(range: InstantRange): Promise<SalesRow[]>;
}
