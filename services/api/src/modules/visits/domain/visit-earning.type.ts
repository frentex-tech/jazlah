/** The causes visits reports to finance; the same strings as finance's FINANCE_REFERENCE_TYPES. */
export const VISIT_EARNING_TYPES = {
  visitFee: 'visit-fee',
  visitFeeCredit: 'visit-fee-credit',
  animalDeposit: 'animal-deposit',
} as const;

/**
 * Money the vendor earned from a visit or an animal (visits.md §4.4): finance records it
 * once per (`referenceType`, `referenceId`) at the vendor's commission.
 */
export type VisitEarning = Readonly<{
  referenceType: (typeof VISIT_EARNING_TYPES)[keyof typeof VISIT_EARNING_TYPES];
  /** The booking (`visit-fee`) or the animal (the other two). */
  referenceId: string;
  vendorId: string;
  /** What the customer paid, VAT included; always above 0. */
  grossHalalas: number;
  /** As the ledger shows it: `VS-<n>` or `AN-000123`. */
  reference: string;
}>;
