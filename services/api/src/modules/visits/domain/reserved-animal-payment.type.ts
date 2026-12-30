import type { Money } from '@common/money/money';

/** An animal's captured deposit payment, else its latest attempt (animals.md §3.1 `depositPayment`), in the payment response's terms. */
export type ReservedAnimalPayment = Readonly<{
  id: string;
  method: 'mada' | 'card';
  status:
    | 'initiated'
    | 'authorized'
    | 'captured'
    | 'failed'
    | 'cancelled'
    | 'refunded'
    | 'partially_refunded';
  amount: Money;
  /** The provider's page while it can be paid; null otherwise. */
  nextAction: Readonly<{
    type: 'redirect';
    redirectUrl: string;
    returnUrl: string;
  }> | null;
  createdAt: Date;
}>;
