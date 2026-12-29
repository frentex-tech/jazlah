import type { VisitEarning } from '../visit-earning.type';

export const VISIT_EARNINGS = Symbol('VISIT_EARNINGS');

/**
 * Tells finance what the vendor earned (visits.md §4.4), written to the outbox inside the
 * caller's transaction (the same one as the state change) and keyed by the cause, so a
 * repeat records nothing twice.
 */
export interface VisitEarnings {
  earned(entry: VisitEarning): Promise<void>;
}
