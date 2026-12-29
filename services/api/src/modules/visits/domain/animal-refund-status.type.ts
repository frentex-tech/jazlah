/** A vendor-cancelled paid deposit's refund (animals.md §3.1): a card/mada refund is `pending` until the provider confirms; a wallet one is `refunded` at once. */
export type AnimalRefundStatus = 'pending' | 'refunded';
