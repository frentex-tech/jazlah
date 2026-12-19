import type { LedgerEntry } from '../domain/ledger-entry.type';
import type { LedgerEntryResponseDto } from './dto/ledger-entry-response.dto';

/** A ledger entry as the API sends it. `settled` is false until payouts are recorded (FIN-API-2). */
export function toLedgerEntryResponse(
  entry: LedgerEntry,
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
    settled: false,
    createdAt: entry.createdAt,
  };
}
