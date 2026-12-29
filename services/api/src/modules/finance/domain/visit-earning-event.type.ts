import type { Money } from '@common/money/money';
import type { VisitEarningReferenceType } from './visit-earning-payload.type';

/** A visit fee, credited visit fee or animal deposit that became a store's, from the feed. */
export type VisitEarningEvent = Readonly<{
  id: string;
  referenceType: VisitEarningReferenceType;
  referenceId: string;
  vendorId: string;
  /** What the customer paid, VAT included. */
  gross: Money;
  /** What the ledger shows for it, e.g. "VS-1001" or "AN-000123". */
  reference: string;
}>;
