import type { PaymentAttempt } from '@modules/payments';

/** A deposit payment attempt as the customer sees it, with the hosted page to open (if any). */
export type AnimalDepositPaymentView = Readonly<{
  attempt: PaymentAttempt;
  nextAction: Readonly<{
    type: 'redirect';
    redirectUrl: string;
    returnUrl: string;
  }> | null;
}>;
