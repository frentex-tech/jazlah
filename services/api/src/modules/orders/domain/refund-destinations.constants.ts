/** Where a refund goes: `card`, back to the card that paid (an order paid otherwise is refunded to the wallet), or `wallet`. */
export const REFUND_DESTINATIONS = ['card', 'wallet'] as const;
