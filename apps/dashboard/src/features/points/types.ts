// A customer's points as the admin sees them (QA U-13, `/v1/admin/customers/{id}/points*`). Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

export type Points = Schemas['PointsResponseDto'];
export type PointsTransaction = Schemas['PointsTransactionResponseDto'];
export type PointsPage = Schemas['PointsTransactionPageResponseDto'];
export type PointsAdjustment = Schemas['AdjustPointsDto'];

export const POINTS_MAX = 1_000_000;

/** Whole points typed with Latin or Arabic digits and optional thousands commas («1,500», «١٥٠٠»); null otherwise. */
export function pointsOf(input: string): number | null {
  let s = input.trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  if (/^\d{1,3}([,٬]\d{3})+$/.test(s)) s = s.replace(/[,٬]/g, '');
  return /^\d{1,7}$/.test(s) ? Number(s) : null;
}

/** Why the adjust dialog cannot send, by field; empty when it can. A debit beyond the balance is refused here too. */
export function pointsErrors(a: { points: number | null; typed: boolean; reason: string; type: PointsAdjustment['type'] }, balance: number) {
  const e: Partial<Record<'points' | 'reason', 'required' | 'invalid' | 'range' | 'insufficient' | 'length'>> = {};
  if (a.points === null) e.points = a.typed ? 'invalid' : 'required';
  else if (a.points < 1 || a.points > POINTS_MAX) e.points = 'range';
  else if (a.type === 'debit' && a.points > balance) e.points = 'insufficient';
  const r = a.reason.trim().length;
  if (r < 3 || r > 500) e.reason = r === 0 ? 'required' : 'length';
  return e;
}
