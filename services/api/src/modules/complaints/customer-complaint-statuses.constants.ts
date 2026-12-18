/** Where a complaint stands, as its customer sees it: `open` is pending with nobody assigned, `in_review` pending with an assignee. */
export const CUSTOMER_COMPLAINT_STATUSES = [
  'open',
  'in_review',
  'resolved',
  'rejected',
] as const;
