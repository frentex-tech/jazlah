/**
 * Where a customer or admin asks a refund to go: `card`, back to the card that paid (an
 * order paid otherwise is refunded to the wallet), or `wallet`. The refund record then
 * says where it went (REFUND_DESTINATIONS).
 */
export const REFUND_CHOICES = ['card', 'wallet'] as const;
