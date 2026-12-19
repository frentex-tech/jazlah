import type { Money } from '@common/money/money';

export const CHARITY_WALLET = Symbol('CHARITY_WALLET');

/** Paying a contribution from the customer's wallet: in full only, never below zero. */
export interface CharityWallet {
  /** Whether the `wallet` flag is on. */
  isEnabled(): Promise<boolean>;
  /** Takes `amount` once per contribution, in the caller's transaction; WALLET_INSUFFICIENT beyond the balance. */
  take(userId: string, contributionId: string, amount: Money): Promise<void>;
}
