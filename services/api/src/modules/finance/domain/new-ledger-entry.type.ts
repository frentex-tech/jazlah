import type { Money } from '@common/money/money';
import type { LedgerEntryKind } from './ledger-entry-kind.type';

/** An entry to record in a store's ledger, once per (`referenceType`, `referenceId`). */
export type NewLedgerEntry = Readonly<{
  vendorId: string;
  kind: LedgerEntryKind;
  referenceType: string;
  referenceId: string;
  orderId: string | null;
  orderNumber: string | null;
  reference: string | null;
  sales: Money;
  commission: Money;
  /** What it moves the balance by: sales plus commission for a sale or refund; never zero. */
  net: Money;
  /** The order's rate for a sale or refund; null otherwise. */
  commissionBasisPoints: number | null;
  /** The admin who recorded it; null for the system. */
  createdById: string | null;
}>;
