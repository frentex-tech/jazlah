import type { Money } from '@common/money/money';

/** A payment's status as its provider confirmed it (the provider's own reference and amount). */
export type VerifiedPaymentStatus = Readonly<{
  providerRef: string;
  status: 'initiated' | 'captured' | 'failed' | 'cancelled' | 'refunded';
  amount: Money;
  redirectUrl: string | null;
}>;
