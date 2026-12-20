import type { WalletCustomers } from '../ports/wallet-customers.port';

/** WalletCustomers in memory (unit tests only): the accounts in `ids` exist; those also in `staff` are not customers. */
export class InMemoryWalletCustomers implements WalletCustomers {
  readonly ids = new Set<string>();
  readonly staff = new Set<string>();

  exists(userId: string): Promise<boolean> {
    return Promise.resolve(this.ids.has(userId));
  }

  isCustomer(userId: string): Promise<boolean> {
    return Promise.resolve(this.ids.has(userId) && !this.staff.has(userId));
  }
}
