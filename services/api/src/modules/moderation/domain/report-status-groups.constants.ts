/**
 * The statuses of a report still to handle (`open`: the partial unique index, the cascade,
 * `reported=true`) and of a closed one (`closed`: the dashboard tab «مغلقة»), contract §3.1.
 */
export const REPORT_STATUS_GROUPS = {
  open: ['open', 'in_review'],
  closed: ['actioned', 'dismissed'],
} as const;
