import type { Money } from '@common/money/money';

export const ANIMAL_DEPOSIT_WALLET = Symbol('ANIMAL_DEPOSIT_WALLET');

/** An animal's deposit on the customer's wallet (animals.md §4.2, §4.1): in full only, once per animal each way, in the caller's transaction. */
export interface AnimalDepositWallet {
  /** Whether the `wallet` flag is on (a give-back never needs it). */
  isEnabled(): Promise<boolean>;
  /** Takes the deposit (`animal_deposit_payment`); WALLET_INSUFFICIENT beyond the balance. */
  take(userId: string, animalId: string, amount: Money): Promise<void>;
  /** Gives the deposit back (`animal_deposit_refund`). */
  giveBack(userId: string, animalId: string, amount: Money): Promise<void>;
}
