import { z } from 'zod';
import { FINANCE_REFERENCE_TYPES } from '../domain/finance-reference-types.constants';

/** A `finance.visit-earnings` payload (VisitEarningPayload), checked where finance reads it: the feed and the VAT report. */
export const VISIT_EARNING_PAYLOAD = z.object({
  referenceType: z.enum([
    FINANCE_REFERENCE_TYPES.visitFee,
    FINANCE_REFERENCE_TYPES.visitFeeCredit,
    FINANCE_REFERENCE_TYPES.animalDeposit,
  ]),
  referenceId: z.uuid(),
  vendorId: z.uuid(),
  // At most 15 digits, so Number() stays a safe integer: a bad row is dropped, never a RangeError.
  grossHalalas: z.string().regex(/^\d{1,15}$/),
  reference: z.string().min(1),
});
