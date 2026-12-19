import type { Money } from '@common/money/money';
import type { LedgerEntryKind } from './ledger-entry-kind.type';

/** One entry of a store's ledger, as recorded (insert-only). Signed: plus is owed to the store. */
export type LedgerEntry = Readonly<{
  id: string;
  vendorId: string;
  kind: LedgerEntryKind;
  /** The order of a sale or refund; null otherwise. */
  orderId: string | null;
  orderNumber: string | null;
  /** The payout number, or the refund's reason; null for a sale. */
  reference: string | null;
  sales: Money;
  commission: Money;
  /** What it moved the balance by; never zero. */
  net: Money;
  balanceAfter: Money;
  createdAt: Date;
}>;
