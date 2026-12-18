import type { PaymentAttempt } from '@modules/payments';

/** A contribution's payment as the customer sees it, with the hosted page to open (if any). */
export type CharityPaymentView = Readonly<{
  attempt: PaymentAttempt;
  nextAction: Readonly<{
    type: 'redirect';
    redirectUrl: string;
    returnUrl: string;
  }> | null;
}>;
