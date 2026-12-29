import type { VisitSlot } from '../domain/visit-slot.type';

/** A bookable slot as customers see it: the seats left (§3.1). */
export type PublicVisitSlotView = Readonly<{
  slot: VisitSlot;
  remaining: number;
}>;
