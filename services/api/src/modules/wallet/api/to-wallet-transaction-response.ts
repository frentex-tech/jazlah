import type { WalletEntry } from '../domain/wallet-entry.type';
import type { WalletTransactionResponseDto } from './dto/wallet-transaction-response.dto';

/** A wallet entry as the API sends it, amounts in halalas. */
export function toWalletTransactionResponse(
  entry: WalletEntry,
): WalletTransactionResponseDto {
  return {
    id: entry.id,
    kind: entry.kind,
    amountHalalas: entry.amount.halalas,
    balanceAfterHalalas: entry.balanceAfter.halalas,
    orderId: entry.orderId,
    note: entry.note,
    createdAt: entry.createdAt,
  };
}
