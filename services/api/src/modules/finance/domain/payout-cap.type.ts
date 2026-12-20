import type { Money } from '@common/money/money';
import type { Payout } from './payout.type';

/** An unpaid payout the balance no longer covers, and what it can still pay (zero: nothing). */
export type PayoutCap = Readonly<{ payout: Payout; amount: Money }>;
