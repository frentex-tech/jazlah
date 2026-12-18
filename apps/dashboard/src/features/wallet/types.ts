// The customer wallet as the admin sees it (WAL-API-1, CAN-DSH-1). Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

export type Wallet = Schemas['WalletResponseDto'];
export type WalletTransaction = Schemas['WalletTransactionResponseDto'];
export type WalletPage = Schemas['WalletTransactionPageResponseDto'];
export type Adjustment = Schemas['AdjustWalletDto'];

export const ADJUST_MIN = 1;
export const ADJUST_MAX = 10_000_000;

/** Why the adjust dialog cannot send, by field; empty when it can. A debit beyond the balance is refused here too. */
export function adjustErrors(a: { amountHalalas: number | null; reason: string; type: Adjustment['type'] }, balance: number) {
  const e: Partial<Record<'amount' | 'reason', 'required' | 'range' | 'insufficient' | 'length'>> = {};
  if (a.amountHalalas === null) e.amount = 'required';
  else if (a.amountHalalas < ADJUST_MIN || a.amountHalalas > ADJUST_MAX) e.amount = 'range';
  else if (a.type === 'debit' && a.amountHalalas > balance) e.amount = 'insufficient';
  const r = a.reason.trim().length;
  if (r < 3 || r > 500) e.reason = r === 0 ? 'required' : 'length';
  return e;
}
