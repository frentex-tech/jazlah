import type { Money } from '@common/money/money';
import type { WALLET_ADJUSTMENT_TYPES } from './wallet-adjustment-types.constants';

/** An admin credit or debit of a customer's wallet. */
export type WalletAdjustment = Readonly<{
  customerId: string;
  type: (typeof WALLET_ADJUSTMENT_TYPES)[number];
  /** Positive: the type says which way it moves. */
  amount: Money;
  reason: string;
}>;
