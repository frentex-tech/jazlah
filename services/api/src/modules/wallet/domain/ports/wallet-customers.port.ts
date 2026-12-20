export const WALLET_CUSTOMERS = Symbol('WALLET_CUSTOMERS');

/** The accounts a wallet belongs to. */
export interface WalletCustomers {
  /** Whether the account exists and is not deleted. */
  exists(userId: string): Promise<boolean>;
  /** Whether the account is a customer's: exists, not deleted, and with no staff, vendor or kitchen access. */
  isCustomer(userId: string): Promise<boolean>;
}
