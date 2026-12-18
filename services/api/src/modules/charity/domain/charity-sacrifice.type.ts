import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';
import type { CHARITY_ANIMALS } from './charity-animals.constants';
import type { CHARITY_SACRIFICE_STATUSES } from './charity-sacrifice-statuses.constants';
import type { CharityProof } from './charity-proof.type';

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
  /** `yyyy-MM-dd` in Riyadh; null before execution or when not given. */
  slaughteredAt: string | null;
  distributionArea: LocalizedText | null;
  familiesServed: number | null;
  /** In the admin's order; empty before execution. */
  proof: readonly CharityProof[];
  createdAt: Date;
}>;
