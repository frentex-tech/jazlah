import type { Money } from '@common/money/money';

/** Refunds made on one Riyadh day of orders delivered or collected, and the VAT they give back (QA M-8). */
export type RefundVatDay = Readonly<{
  date: string;
  refunded: Money;
  vat: Money;
}>;
