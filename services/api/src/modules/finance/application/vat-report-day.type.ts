import type { Money } from '@common/money/money';
import type { VatDay } from '../domain/vat-day.type';

/**
 * One day of the VAT report: the orders handed over and the visit earnings earned that
 * day (#1055; `total` and `vat` hold both, `visitTotal` and `visitVat` the visits' part),
 * and the refunds made that day (QA M-8) with the VAT they give back; net VAT = output
 * VAT − refunds' VAT (below 0 on a day of refunds only).
 */
export type VatReportDay = VatDay &
  Readonly<{
    visitEarnings: number;
    visitTotal: Money;
    visitVat: Money;
    refunded: Money;
    refundedVat: Money;
    netVat: Money;
  }>;
