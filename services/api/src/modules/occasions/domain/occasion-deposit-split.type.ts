import type { Money } from '@common/money/money';

/** A quote split into the deposit and the balance; the two always sum to the quote. */
export type OccasionDepositSplit = Readonly<{ deposit: Money; balance: Money }>;
