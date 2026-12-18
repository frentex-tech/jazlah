import type { CHARITY_ANIMALS } from './charity-animals.constants';

/** The Sahm Al-Khair rules (FR-CHR-02). */
export type CharitySettings = Readonly<{
  autoOpenNext: boolean;
  nextAnimal: (typeof CHARITY_ANIMALS)[number];
  nextTotalShares: number;
  nextPriceHalalasPerShare: number;
  maxSharesPerContribution: number;
}>;
