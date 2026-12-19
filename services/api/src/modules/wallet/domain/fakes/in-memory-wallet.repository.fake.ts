import { Money } from '@common/money/money';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { LockedWallet } from '../locked-wallet.type';
import type { WalletEntry } from '../wallet-entry.type';
import type { WalletMovement } from '../wallet-movement.type';
import type { WalletRepository } from '../ports/wallet.repository.port';

/** A wallet as the fake keeps it. */
type StoredWallet = Readonly<{ id: string; userId: string; balance: Money }>;

/** An entry as the fake keeps it, with what the table also stores. */
type StoredEntry = WalletEntry &
  Readonly<{ walletId: string; referenceType: string; referenceId: string }>;

/**
 * WalletRepository in memory (unit tests only): ids are counters, entries get
 * `createdAt` one second apart, a cause is unique as `(reference_type, reference_id)`.
 * `wallets` and `entries` are replaced on every write, so a fake transaction can put
 * them back. Row locks are the fake transaction's (it runs one at a time).
 */
export class InMemoryWalletRepository implements WalletRepository {
  wallets: readonly StoredWallet[] = [];
  entries: readonly StoredEntry[] = [];
  private nextId = 1;

  balanceOf(userId: string): Promise<Money> {
    return Promise.resolve(
      this.wallets.find((wallet) => wallet.userId === userId)?.balance ??
        Money.zero(),
    );
  }

  lockForWrite(userId: string): Promise<LockedWallet> {
    let wallet = this.wallets.find((row) => row.userId === userId);
    if (wallet === undefined) {
      wallet = { id: `wallet-${this.nextId++}`, userId, balance: Money.zero() };
      this.wallets = [...this.wallets, wallet];
    }
    return Promise.resolve({ id: wallet.id, balance: wallet.balance });
  }

  findByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<WalletEntry | null> {
    return Promise.resolve(
      this.entries.find(
        (entry) =>
          entry.referenceType === referenceType &&
          entry.referenceId === referenceId,
      ) ?? null,
    );
  }

  append(
    wallet: LockedWallet,
    movement: WalletMovement,
    balanceAfter: Money,
  ): Promise<WalletEntry> {
    if (this.findByReferenceNow(movement) || balanceAfter.halalas < 0) {
      throw new Error('constraint violated');
    }
    const entry: StoredEntry = {
      id: `entry-${this.nextId++}`,
      walletId: wallet.id,
      kind: movement.kind,
      amount: movement.amount,
      balanceAfter,
      orderId: movement.orderId,
      note: movement.note,
      referenceType: movement.referenceType,
      referenceId: movement.referenceId,
      createdAt: new Date(this.entries.length * 1000),
    };
    this.entries = [...this.entries, entry];
    this.wallets = this.wallets.map((row) =>
      row.id === wallet.id ? { ...row, balance: balanceAfter } : row,
    );
    return Promise.resolve(entry);
  }

  list(userId: string, page: PageRequest): Promise<Page<WalletEntry>> {
    const wallet = this.wallets.find((row) => row.userId === userId);
    return Promise.resolve(
      keysetPage(
        this.entries.filter((entry) => entry.walletId === wallet?.id),
        page,
      ),
    );
  }

  private findByReferenceNow(movement: WalletMovement): boolean {
    return this.entries.some(
      (entry) =>
        entry.referenceType === movement.referenceType &&
        entry.referenceId === movement.referenceId,
    );
  }
}
