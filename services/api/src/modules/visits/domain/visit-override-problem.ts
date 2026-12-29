import type { VisitSlot } from './visit-slot.type';
import { visitSlotsProblem } from './visit-slots-problem';

/**
 * What breaks an override's day (visits.md §3.6), as a constraint name on `slots`, or
 * null: the slot list rules, plus `closedWithSlots` (closed needs `[]`) and
 * `openWithoutSlots` (an open day with no slots: send `closed: true`).
 */
export function visitOverrideProblem(
  closed: boolean,
  slots: readonly VisitSlot[],
): string | null {
  if (closed) return slots.length === 0 ? null : 'closedWithSlots';
  if (slots.length === 0) return 'openWithoutSlots';
  return visitSlotsProblem(slots);
}
