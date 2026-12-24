import type { Money } from '@common/money/money';

/** What one captured payment can still take back to its card (`Refundable.cardParts`). */
export type RefundCardPart = Readonly<{ paymentId: string; left: Money }>;
