import type { Money } from '@common/money/money';

/** What can still be refunded of an order: in all, and of it back to the card that paid. */
export type OrderRefundable = Readonly<{ total: Money; card: Money }>;
