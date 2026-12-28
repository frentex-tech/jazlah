import type { VisitWeekday } from './visit-weekday.type';

/** Which override a write targets: a weekday's, or one Riyadh date's (`yyyy-MM-dd`). */
export type VisitOverrideScope = Readonly<
  { weekday: VisitWeekday; date: null } | { weekday: null; date: string }
>;
