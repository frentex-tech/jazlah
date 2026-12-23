import type { OccasionTimelineKind } from './occasion-timeline-kind.type';

/**
 * Order of timeline rows written at one instant, following the lifecycle: an auto-quoted
 * POST reads created → quoted, an expire-on-read before a quote reads expired → quoted.
 * The row ids (random uuids) can't break the tie. A `Record` so a new kind must get a rank.
 */
export const OCCASION_TIMELINE_TIE_RANKS: Readonly<
  Record<OccasionTimelineKind, number>
> = {
  created: 0,
  expired: 1,
  change_requested: 2,
  quoted: 3,
  accepted: 4,
  rejected: 5,
  cancelled: 6,
  deposit_paid: 7,
  paid_full: 8,
  balance_cod: 9,
  balance_paid: 10,
  balance_overdue: 11,
  fulfilled: 12,
};
