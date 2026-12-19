import type { LedgerEntryView } from '../application/ledger-entry-view.type';
import type { LedgerEntryResponseDto } from './dto/ledger-entry-response.dto';

/** A ledger entry as the API sends it. */
export function toLedgerEntryResponse(
  entry: LedgerEntryView,
): LedgerEntryResponseDto {
  return {
    id: entry.id,
    kind: entry.kind,
    orderId: entry.orderId,
    orderNumber: entry.orderNumber,
    reference: entry.reference,
    salesHalalas: entry.sales.halalas,
    commissionHalalas: entry.commission.halalas,
    netHalalas: entry.net.halalas,
    balanceAfterHalalas: entry.balanceAfter.halalas,
    settled: entry.settled,
    createdAt: entry.createdAt,
  };
}
