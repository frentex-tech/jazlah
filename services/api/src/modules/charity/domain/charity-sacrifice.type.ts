import type { Money } from '@common/money/money';
import type { CHARITY_ANIMALS } from './charity-animals.constants';
import type { CHARITY_SACRIFICE_STATUSES } from './charity-sacrifice-statuses.constants';

/** A Sahm Al-Khair sacrifice with what is left of it now. */
export type CharitySacrifice = Readonly<{
  id: string;
  number: number;
  animal: (typeof CHARITY_ANIMALS)[number];
  status: (typeof CHARITY_SACRIFICE_STATUSES)[number];
  totalShares: number;
  /** Paid shares count; so do pending ones until their hold ends. */
  takenShares: number;
  paidShares: number;
  pricePerShare: Money;
  executedAt: Date | null;
  createdAt: Date;
}>;
