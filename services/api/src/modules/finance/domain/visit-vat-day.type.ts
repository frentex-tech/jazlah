import type { Money } from '@common/money/money';

/**
 * Visit earnings (visit fees, lapsed credits, forfeited deposits: visits.md §4.4) earned on
 * one Riyadh day, every vendor's, the platform's too, with the VAT inside them (#1055).
 */
export type VisitVatDay = Readonly<{
  date: string;
  earnings: number;
  total: Money;
  vat: Money;
}>;
