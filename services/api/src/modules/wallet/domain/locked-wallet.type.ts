import type { Money } from '@common/money/money';

/** A wallet whose row is locked for the rest of the transaction. */
export type LockedWallet = Readonly<{
  id: string;
  balance: Money;
}>;
