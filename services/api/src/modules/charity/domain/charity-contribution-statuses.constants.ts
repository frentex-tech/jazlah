/** A contribution holds its shares while `pending_payment`, keeps them when `paid`, and gives them back when `failed` (declined or timed out). */
export const CHARITY_CONTRIBUTION_STATUSES = [
  'pending_payment',
  'paid',
  'failed',
] as const;
