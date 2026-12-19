import type { Money } from '@common/money/money';

export const CHECKOUT_WALLET = Symbol('CHECKOUT_WALLET');

/** The customer's wallet as checkout shows it. */
export interface CheckoutWallet {
  /** The balance; null while the wallet is switched off (the `wallet` flag). */
  balanceOf(userId: string): Promise<Money | null>;
}
