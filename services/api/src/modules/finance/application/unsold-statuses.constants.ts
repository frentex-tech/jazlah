/** The final order statuses that are never a sale: a refund of such an order records nothing. */
export const UNSOLD_STATUSES: readonly string[] = ['cancelled', 'returned'];
