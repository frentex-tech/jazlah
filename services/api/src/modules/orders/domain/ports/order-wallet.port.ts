import type { Money } from '@common/money/money';

export const ORDER_WALLET = Symbol('ORDER_WALLET');

/** The customer's wallet as orders pay with it. Each move happens once per `reference`, in the caller's transaction. */
export interface OrderWallet {
  /**
   * Takes `amount` for the order. WALLET_INSUFFICIENT (`details.balanceHalalas`) beyond
   * the balance, and with `balanceHalalas` 0 while the wallet is switched off.
   */
  take(
    userId: string,
    orderId: string,
    amount: Money,
    reference: string,
  ): Promise<void>;

  /** Gives `amount` back for the order, whether or not the wallet is switched on. */
  giveBack(
    userId: string,
    orderId: string,
    amount: Money,
    reference: string,
  ): Promise<void>;
}
