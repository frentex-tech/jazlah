/**
 * Why a request waits for an admin quote. The first three come from the review rule at
 * `POST`, checked in this order (`reviewReasonFor`); `change_request` from the customer's
 * request-change.
 */
export const OCCASION_REVIEW_REASONS = [
  'carcasses',
  'amount',
  'notes',
  'change_request',
] as const;
