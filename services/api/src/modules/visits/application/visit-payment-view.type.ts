import type { PaymentAttempt } from '@modules/payments';

/** A booking's latest online attempt as the customer sees it, with the hosted page while it can be paid. */
export type VisitPaymentView = Readonly<{
  attempt: PaymentAttempt;
  nextAction: Readonly<{
    type: 'redirect';
    redirectUrl: string;
    returnUrl: string;
  }> | null;
}>;
