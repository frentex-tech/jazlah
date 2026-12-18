import { Money } from '@common/money/money';
import type { WalletEntry } from '../domain/wallet-entry.type';
import type { WalletTransactionKind } from '../domain/wallet-transaction-kind.type';

/** A `wallet_transactions` row as the repository reads it (the Prisma row has these fields). */
type WalletTransactionRow = Readonly<{
  id: string;
  kind: WalletTransactionKind;
  amountHalalas: number;
  balanceAfterHalalas: number;
  orderId: string | null;
  note: string | null;
  createdAt: Date;
}>;

/** A `wallet_transactions` row as an entry, amounts as `Money`. */
export function toWalletEntry(row: WalletTransactionRow): WalletEntry {
  return {
    id: row.id,
    kind: row.kind,
    amount: Money.of(row.amountHalalas),
    balanceAfter: Money.of(row.balanceAfterHalalas),
    orderId: row.orderId,
    note: row.note,
    createdAt: row.createdAt,
  };
}
