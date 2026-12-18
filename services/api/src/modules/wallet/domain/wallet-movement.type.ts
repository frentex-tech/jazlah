import type { Money } from '@common/money/money';
import type { WalletTransactionKind } from './wallet-transaction-kind.type';

/**
 * A movement to record on a customer's wallet. `referenceType` and `referenceId` name
 * its cause (an adjustment's idempotency key, a payment, a refund): the same cause moves
 * the balance once, however often it is recorded.
 */
export type WalletMovement = Readonly<{
  userId: string;
  kind: WalletTransactionKind;
  /** Signed: positive adds, negative takes; never zero. */
  amount: Money;
  referenceType: string;
  referenceId: string;
  orderId: string | null;
  /** The admin who made an adjustment; null otherwise. */
  actorId: string | null;
  note: string | null;
}>;
