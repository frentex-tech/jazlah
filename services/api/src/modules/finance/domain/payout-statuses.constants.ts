/** A payout: `scheduled` (to transfer), `paid` (transferred, with its reference) or `on_hold` (the vendor is suspended). */
export const PAYOUT_STATUSES = ['scheduled', 'paid', 'on_hold'] as const;
