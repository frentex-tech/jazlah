import type { VisitSlot } from './visit-slot.type';
import type { VisitWeekday } from './visit-weekday.type';

/** A vendor's override of the default slots, for a weekday or for one Riyadh date (`yyyy-MM-dd`, D3). */
export type VisitOverride = Readonly<
  {
    closed: boolean;
    slots: readonly VisitSlot[];
  } & ({ weekday: VisitWeekday; date: null } | { weekday: null; date: string })
>;
