/**
 * A report's status (contract §3.1). `open` is not handled yet; `in_review` had a removal
 * or a warning; `actioned` and `dismissed` are closed and final.
 */
export const REPORT_STATUSES = [
  'open',
  'in_review',
  'actioned',
  'dismissed',
] as const;
