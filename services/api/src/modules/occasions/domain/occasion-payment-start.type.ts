import type { Money } from '@common/money/money';

/** A payment of a request's order to start (`OccasionPayments.start`). */
export type OccasionPaymentStart = Readonly<{
  orderId: string;
  part: 'deposit' | 'balance' | 'full';
  method: 'mada' | 'card';
  amount: Money;
  /** Set for the web: the return page's language. */
  webLocale: 'ar' | 'en' | null;
  createdAt: Date;
  idempotencyKey: string;
}>;
