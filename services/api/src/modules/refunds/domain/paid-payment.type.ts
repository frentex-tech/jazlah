import type { Money } from '@common/money/money';

/** An order's payment as `refundableOf` reads it: its amount, and whether it was captured (refunds count only on those). */
export type PaidPayment = Readonly<{
  id: string;
  amount: Money;
  captured: boolean;
}>;
