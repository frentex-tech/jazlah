import type { FINANCE_REFERENCE_TYPES } from './finance-reference-types.constants';

/** The causes a visit earning can have (FINANCE_REFERENCE_TYPES). */
export type VisitEarningReferenceType = (typeof FINANCE_REFERENCE_TYPES)[
  'visitFee' | 'visitFeeCredit' | 'animalDeposit'];

/**
 * What visits writes on `finance.visit-earnings`: the store earned `grossHalalas`
 * (digits, VAT included, what the customer paid) for `referenceType`/`referenceId`
 * (recorded once per pair), shown as `reference`.
 */
export type VisitEarningPayload = Readonly<{
  referenceType: VisitEarningReferenceType;
  referenceId: string;
  vendorId: string;
  grossHalalas: string;
  reference: string;
}>;
