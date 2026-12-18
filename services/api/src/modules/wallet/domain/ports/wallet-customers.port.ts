export const WALLET_CUSTOMERS = Symbol('WALLET_CUSTOMERS');

/** The accounts a wallet belongs to. */
export interface WalletCustomers {
  /** Whether the account exists and is not deleted. */
  exists(userId: string): Promise<boolean>;
}
