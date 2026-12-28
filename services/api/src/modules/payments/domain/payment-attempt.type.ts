import type { Money } from '@common/money/money';
import type { PaymentOccasionPart } from './payment-occasion-part.type';

export interface PaymentAttempt {
  id: string;
  /** The order paid; null for a Sahm Al-Khair contribution's payment (`charityContributionId`). Exactly one of the two is set. */
  orderId: string | null;
  /** The Sahm Al-Khair contribution paid; null for an order's payment. */
  charityContributionId: string | null;
  /** The reserved animal whose deposit it pays (animals.md D5); absent for every other payment. */
  reservedAnimalId?: string;
  provider: 'fake' | 'geidea';
  method: 'mada' | 'card';
  amount: Money;
  status: 'initiated' | 'captured' | 'failed' | 'cancelled' | 'refunded';
  providerRef: string | null;
  webLocale?: 'ar' | 'en';
  /** The part of an occasion request it pays; absent for every other payment. */
  occasionPart?: PaymentOccasionPart;
  redirectUrl: string | null;
  createdAt: Date;
}
