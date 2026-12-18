import type { Money } from '@common/money/money';
import type { WalletTransactionKind } from './wallet-transaction-kind.type';

/** One movement of a wallet, as recorded (insert-only). */
export type WalletEntry = Readonly<{
  id: string;
  kind: WalletTransactionKind;
  /** Signed: positive added, negative taken; never zero. */
  amount: Money;
  balanceAfter: Money;
  /** The order it is about; null for an admin adjustment. */
  orderId: string | null;
  /** The admin's reason for an adjustment; null otherwise. */
  note: string | null;
  createdAt: Date;
}>;
