import type { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { LockedWallet } from '../locked-wallet.type';
import type { WalletEntry } from '../wallet-entry.type';
import type { WalletMovement } from '../wallet-movement.type';

export const WALLET_REPOSITORY = Symbol('WALLET_REPOSITORY');

/**
 * Where wallets and their insert-only ledger are kept (tables `wallets`,
 * `wallet_transactions`). The stored balance is a cache of the sum of the entries, moved
 * only by `append` under the wallet's row lock.
 */
export interface WalletRepository {
  /** The customer's balance; zero before their first movement. */
  balanceOf(userId: string): Promise<Money>;

  /** The customer's wallet, made if missing, with its row locked (`SELECT … FOR UPDATE`). Call inside a transaction. */
  lockForWrite(userId: string): Promise<LockedWallet>;

  /** The entry recorded for this cause; null for none. */
  findByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<WalletEntry | null>;

  /** Adds the entry and sets the balance to `balanceAfter`. Call after `lockForWrite`, in its transaction. */
  append(
    wallet: LockedWallet,
    movement: WalletMovement,
    balanceAfter: Money,
  ): Promise<WalletEntry>;

  /** One page of the customer's entries, newest first. */
  list(userId: string, page: PageRequest): Promise<Page<WalletEntry>>;
}
