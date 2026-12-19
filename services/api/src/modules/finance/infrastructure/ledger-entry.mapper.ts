import { Money } from '@common/money/money';
import type { LedgerEntry } from '../domain/ledger-entry.type';
import type { LedgerEntryKind } from '../domain/ledger-entry-kind.type';

/** A `vendor_ledger_entries` row with its account's store, as the repository reads it. */
type LedgerEntryRow = Readonly<{
  id: string;
  kind: LedgerEntryKind;
  orderId: string | null;
  orderNumber: string | null;
  reference: string | null;
  salesHalalas: bigint;
  commissionHalalas: bigint;
  netHalalas: bigint;
  balanceAfterHalalas: bigint;
  createdAt: Date;
  account: Readonly<{ vendorId: string }>;
}>;

/** A ledger row as an entry, amounts as `Money` (`Money.of` refuses what passes 2^53). */
export function toLedgerEntry(row: LedgerEntryRow): LedgerEntry {
  return {
    id: row.id,
    vendorId: row.account.vendorId,
    kind: row.kind,
    orderId: row.orderId,
    orderNumber: row.orderNumber,
    reference: row.reference,
    sales: Money.of(Number(row.salesHalalas)),
    commission: Money.of(Number(row.commissionHalalas)),
    net: Money.of(Number(row.netHalalas)),
    balanceAfter: Money.of(Number(row.balanceAfterHalalas)),
    createdAt: row.createdAt,
  };
}
