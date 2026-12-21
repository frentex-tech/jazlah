import type { Money } from '@common/money/money';
import type { VatDay } from '../domain/vat-day.type';

/**
 * One day of the VAT report: the orders handed over, and the refunds made that day (QA
 * M-8) with the VAT they give back; net VAT = output VAT − refunds' VAT (below 0 on a day
 * of refunds only).
 */
export type VatReportDay = VatDay &
  Readonly<{ refunded: Money; refundedVat: Money; netVat: Money }>;
