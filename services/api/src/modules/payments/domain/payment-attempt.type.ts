import type { Money } from '@common/money/money';

export interface PaymentAttempt {
  id: string;
  orderId: string;
  provider: 'fake' | 'geidea';
  method: 'mada' | 'card';
  amount: Money;
  status: 'initiated' | 'captured' | 'failed' | 'cancelled' | 'refunded';
  providerRef: string | null;
  webLocale?: 'ar' | 'en';
  redirectUrl: string | null;
  createdAt: Date;
}
