/** The order statuses before preparing: a cancel from one gives the day's carcasses back (contract §6.4). */
export const OCCASION_RELEASE_FROM: readonly string[] = [
  'pending_payment',
  'new',
  'confirmed',
];
