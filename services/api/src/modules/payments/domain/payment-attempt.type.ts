import type { Money } from '@common/money/money';

export interface PaymentAttempt {
  id: string;
  /** The order paid; null for a Sahm Al-Khair contribution's payment (`charityContributionId`). Exactly one of the two is set. */
  orderId: string | null;
  /** The Sahm Al-Khair contribution paid; null for an order's payment. */
  charityContributionId: string | null;
  provider: 'fake' | 'geidea';
  method: 'mada' | 'card';
  amount: Money;
  status: 'initiated' | 'captured' | 'failed' | 'cancelled' | 'refunded';
  providerRef: string | null;
  webLocale?: 'ar' | 'en';
  redirectUrl: string | null;
  createdAt: Date;
}
