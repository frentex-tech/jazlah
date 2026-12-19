import type { Money } from '@common/money/money';

/** Orders delivered or collected on one Riyadh day, with their totals and output VAT. */
export type VatDay = Readonly<{
  date: string;
  orders: number;
  total: Money;
  vat: Money;
}>;
