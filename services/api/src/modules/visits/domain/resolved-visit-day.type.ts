import type { VisitDaySource } from './visit-day-source.type';
import type { VisitSlot } from './visit-slot.type';

/** A vendor's slots on one day after D3; `slots` is empty when closed. */
export type ResolvedVisitDay = Readonly<{
  source: VisitDaySource;
  closed: boolean;
  slots: readonly VisitSlot[];
}>;
