import type { Money } from '@common/money/money';
import type { OccasionDepositSplit } from './occasion-deposit-split.type';

/** The quote's split and what is still to pay of each part once a linked animal's prepaid amount is taken off (`occasionDueAmounts`). */
export type OccasionDueAmounts = OccasionDepositSplit &
  Readonly<{
    /** The linked animal's deposit + visit-fee credit; zero without one. */
    prepaid: Money;
    depositDue: Money;
    balanceDue: Money;
  }>;
