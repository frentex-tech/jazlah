import type { VisitSlot } from '../domain/visit-slot.type';

/** A slot of the vendor calendar: its seats taken and left (§5.3). */
export type VisitCalendarSlotView = Readonly<{
  slot: VisitSlot;
  booked: number;
  remaining: number;
}>;
