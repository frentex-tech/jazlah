import { VISIT_SLOT_LIMITS } from './visit-slot-limits.constants';
import type { VisitSlot } from './visit-slot.type';

/**
 * What breaks the slot list rules (visits.md §3.6), as a VALIDATION_FAILED constraint
 * name, or null: `maxSlots` (more than 8), `quarterHour` (a time off the 15-minute
 * steps), `endBeforeStart`, `overlap` (overlapping or out of time order), `capacity`
 * (outside 1 to 500). An empty list passes (a closed day).
 */
export function visitSlotsProblem(slots: readonly VisitSlot[]): string | null {
  if (slots.length > VISIT_SLOT_LIMITS.maxSlots) return 'maxSlots';
  for (const [index, slot] of slots.entries()) {
    if (
      slot.startMinute % VISIT_SLOT_LIMITS.stepMinutes !== 0 ||
      slot.endMinute % VISIT_SLOT_LIMITS.stepMinutes !== 0
    )
      return 'quarterHour';
    if (slot.endMinute <= slot.startMinute) return 'endBeforeStart';
    if (
      !Number.isInteger(slot.capacity) ||
      slot.capacity < VISIT_SLOT_LIMITS.minCapacity ||
      slot.capacity > VISIT_SLOT_LIMITS.maxCapacity
    )
      return 'capacity';
    const previous = slots[index - 1];
    if (previous !== undefined && slot.startMinute < previous.endMinute)
      return 'overlap';
  }
  return null;
}
