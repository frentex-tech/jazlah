import type { Money } from '@common/money/money';

/** A store's account whose row is locked for the rest of the transaction. */
export type LockedAccount = Readonly<{
  id: string;
  balance: Money;
}>;
