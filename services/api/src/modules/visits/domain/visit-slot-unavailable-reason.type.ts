import type { VISIT_SLOT_UNAVAILABLE_REASONS } from './visit-slot-unavailable-reasons.constants';

export type VisitSlotUnavailableReason =
  (typeof VISIT_SLOT_UNAVAILABLE_REASONS)[number];
