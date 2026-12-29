import { Money } from '@common/money/money';
import { keysetPage } from '@common/pagination/keyset-page.fake';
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
import type { VendorLedgerRepository } from '../ports/vendor-ledger.repository.port';

/** An account as the fake keeps it. */
type StoredAccount = Readonly<{
  id: string;
  vendorId: string;
  balance: Money;
  createdAt: Date;
}>;

/** An entry as the fake keeps it, with its cause. */
type StoredEntry = LedgerEntry &
  Readonly<{ referenceType: string; referenceId: string }>;

/**
 * VendorLedgerRepository in memory (unit tests only): ids are counters, entries get
 * `createdAt` from `now` (one second apart unless set), a cause is unique. `accounts` and
 * `entries` are replaced on every write, so a fake transaction can put them back.
 */
export class InMemoryVendorLedger implements VendorLedgerRepository {
  accounts: readonly StoredAccount[] = [];
  entries: readonly StoredEntry[] = [];
  /** When the next entry is recorded; moves one second after each. */
  now = new Date('2026-12-20T09:00:00.000Z');
  private nextId = 1;

  lockAccount(vendorId: string): Promise<LockedAccount> {
    let account = this.accounts.find((row) => row.vendorId === vendorId);
    if (account === undefined) {
      account = {
        id: `account-${this.nextId++}`,
        vendorId,
        balance: Money.zero(),
        createdAt: new Date(this.now),
      };
      this.accounts = [...this.accounts, account];
    }
    return Promise.resolve({ id: account.id, balance: account.balance });
  }

  findByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<LedgerEntry | null> {
    return Promise.resolve(
      this.entries.find(
        (entry) =>
          entry.referenceType === referenceType &&
          entry.referenceId === referenceId,
      ) ?? null,
    );
  }

  append(
    account: LockedAccount,
    entry: NewLedgerEntry,
    balanceAfter: Money,
  ): Promise<LedgerEntry> {
    const duplicate = this.entries.some(
      (row) =>
        row.referenceType === entry.referenceType &&
        row.referenceId === entry.referenceId,
    );
    if (duplicate || entry.net.halalas === 0) {
      throw new Error('constraint violated');
    }
    const stored: StoredEntry = {
      id: `entry-${this.nextId++}`,
      vendorId: entry.vendorId,
      kind: entry.kind,
      orderId: entry.orderId,
      orderNumber: entry.orderNumber,
      reference: entry.reference,
      sales: entry.sales,
      commission: entry.commission,
      net: entry.net,
      balanceAfter,
      createdAt: new Date(this.now),
      referenceType: entry.referenceType,
      referenceId: entry.referenceId,
    };
    this.now = new Date(this.now.getTime() + 1000);
    this.entries = [...this.entries, stored];
    this.accounts = this.accounts.map((row) =>
      row.id === account.id ? { ...row, balance: balanceAfter } : row,
    );
    return Promise.resolve(stored);
  }

  orderAmounts(orderId: string): Promise<SaleAmounts> {
    const mine = this.entries.filter(
      (entry) =>
        entry.orderId === orderId &&
        (entry.kind === 'sale' || entry.kind === 'refund'),
    );
    return Promise.resolve({
      sales: Money.sum(mine.map((entry) => entry.sales)),
      commission: Money.sum(mine.map((entry) => entry.commission)),
    });
  }

  netSince(vendorId: string, since: Date): Promise<Money> {
    return Promise.resolve(
      Money.sum(
        this.entries
          .filter(
            (entry) =>
              entry.vendorId === vendorId &&
              entry.kind !== 'payout' &&
              entry.createdAt >= since,
          )
          .map((entry) => entry.net),
      ),
    );
  }

  firstEntryAt(vendorId: string): Promise<Date | null> {
    const times = this.entries
      .filter((entry) => entry.vendorId === vendorId && entry.kind !== 'payout')
      .map((entry) => entry.createdAt.getTime());
    return Promise.resolve(
      times.length === 0 ? null : new Date(Math.min(...times)),
    );
  }

  balanceOf(vendorId: string): Promise<Money> {
    return Promise.resolve(
      this.accounts.find((row) => row.vendorId === vendorId)?.balance ??
        Money.zero(),
    );
  }

  list(
    vendorId: string,
    range: InstantRange,
    page: PageRequest,
  ): Promise<Page<LedgerEntry>> {
    return Promise.resolve(keysetPage(this.within(vendorId, range), page));
  }

  listAll(vendorId: string, range: InstantRange): Promise<LedgerEntry[]> {
    return Promise.resolve(
      this.within(vendorId, range).sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
      ),
    );
  }

  totals(range: InstantRange, vendorId: string | null): Promise<LedgerTotals> {
    const mine = this.entries.filter(
      (entry) =>
        (vendorId === null || entry.vendorId === vendorId) &&
        inRange(entry.createdAt, range) &&
        (entry.kind === 'sale' || entry.kind === 'refund'),
    );
    return Promise.resolve({
      sales: Money.sum(mine.map((entry) => entry.sales)),
      commission: Money.zero().subtract(
        Money.sum(mine.map((entry) => entry.commission)),
      ),
      orders: mine.filter(
        (entry) => entry.kind === 'sale' && entry.orderId !== null,
      ).length,
    });
  }

  balances(
    filter: BalanceFilter,
    page: PageRequest,
  ): Promise<Page<VendorBalance>> {
    const kept = this.accounts.filter((account) => {
      if (filter.kind === 'all') return true;
      if (filter.kind === 'only')
        return filter.vendorIds.includes(account.vendorId);
      return (
        !filter.vendorIds.includes(account.vendorId) &&
        account.balance.halalas > 0 === filter.positive
      );
    });
    const found = keysetPage(kept, page);
    return Promise.resolve({
      nextCursor: found.nextCursor,
      items: found.items.map((account) => {
        const mine = this.entries.filter(
          (entry) =>
            entry.vendorId === account.vendorId &&
            (entry.kind === 'sale' || entry.kind === 'refund'),
        );
        return {
          vendorId: account.vendorId,
          sales: Money.sum(mine.map((entry) => entry.sales)),
          commission: Money.zero().subtract(
            Money.sum(mine.map((entry) => entry.commission)),
          ),
          balance: account.balance,
          createdAt: account.createdAt,
        };
      }),
    });
  }

  positiveBalances(): Promise<ReadonlyMap<string, Money>> {
    return Promise.resolve(
      new Map(
        this.accounts
          .filter((account) => account.balance.halalas > 0)
          .map((account) => [account.vendorId, account.balance]),
      ),
    );
  }

  salesByDay(range: InstantRange): Promise<SalesRow[]> {
    const start = range.start?.getTime() ?? 0;
    return Promise.resolve(
      this.salesBy(range, (entry) =>
        String(Math.floor((entry.createdAt.getTime() - start) / 86_400_000)),
      ),
    );
  }

  salesByVendor(range: InstantRange): Promise<SalesRow[]> {
    return Promise.resolve(this.salesBy(range, (entry) => entry.vendorId));
  }

  private salesBy(
    range: InstantRange,
    keyOf: (entry: LedgerEntry) => string,
  ): SalesRow[] {
    const groups = new Map<string, LedgerEntry[]>();
    for (const entry of this.entries) {
      if (entry.kind !== 'sale' && entry.kind !== 'refund') continue;
      if (!inRange(entry.createdAt, range)) continue;
      const key = keyOf(entry);
      groups.set(key, [...(groups.get(key) ?? []), entry]);
    }
    return [...groups].map(([key, rows]) => ({
      key,
      orders: rows.filter(
        (entry) => entry.kind === 'sale' && entry.orderId !== null,
      ).length,
      sales: Money.sum(rows.map((entry) => entry.sales)),
      commission: Money.zero().subtract(
        Money.sum(rows.map((entry) => entry.commission)),
      ),
    }));
  }

  private within(vendorId: string, range: InstantRange): LedgerEntry[] {
    return this.entries.filter(
      (entry) => entry.vendorId === vendorId && inRange(entry.createdAt, range),
    );
  }
}

function inRange(at: Date, range: InstantRange): boolean {
  return (
    (range.start === null || at >= range.start) &&
    (range.end === null || at < range.end)
  );
}
