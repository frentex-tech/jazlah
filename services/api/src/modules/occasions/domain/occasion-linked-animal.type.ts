import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';

/**
 * The reserved animal linked to a request (animals.md §4.4), as the visits module answers
 * it (`OccasionLinkedAnimals`). Its deposit and visit-fee credit count as already paid
 * toward the occasion (`occasionDueAmounts`).
 */
export type OccasionLinkedAnimal = Readonly<{
  id: string;
  /** Already formatted: `AN-` and 6 digits. */
  number: string;
  product: Readonly<{
    id: string;
    name: LocalizedText;
    /** The product's first image's public URL; null without one. */
    imageUrl: string | null;
  }>;
  size: Readonly<{
    id: string;
    name: LocalizedText;
    approxWeightGrams: number;
    /** Null when the size has no tag. */
    tag: LocalizedText | null;
  }>;
  tagNumber: string;
  agreedPrice: Money;
  deposit: Money;
  visitFeeCredit: Money;
}>;
