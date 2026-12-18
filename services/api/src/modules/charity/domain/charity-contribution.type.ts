import type { Money } from '@common/money/money';
import type { CHARITY_CONTRIBUTION_STATUSES } from './charity-contribution-statuses.constants';
import type { CHARITY_INTENTIONS } from './charity-intentions.constants';

/** A customer's shares in a sacrifice. */
export type CharityContribution = Readonly<{
  id: string;
  userId: string;
  sacrificeId: string;
  shares: number;
  amount: Money;
  intention: (typeof CHARITY_INTENTIONS)[number];
  onBehalfOf: string | null;
  status: (typeof CHARITY_CONTRIBUTION_STATUSES)[number];
  /** Until when the shares are held; null once paid or failed. */
  expiresAt: Date | null;
  paidAt: Date | null;
  createdAt: Date;
}>;
