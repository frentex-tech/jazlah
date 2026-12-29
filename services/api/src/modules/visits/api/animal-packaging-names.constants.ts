import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { PRODUCT_PACKAGINGS } from '@modules/catalog';

/**
 * The packagings' names on the animal's schedule screen (animals.md §4.3). ASSUMPTION:
 * the catalog names no packaging (the apps name them); these are the contract's words,
 * and the backend owner reviews the Arabic.
 */
export const ANIMAL_PACKAGING_NAMES: Readonly<
  Record<(typeof PRODUCT_PACKAGINGS)[number], LocalizedText>
> = {
  trays: { ar: 'صحون', en: 'Trays' },
  bags: { ar: 'أكياس', en: 'Bags' },
  vacuum: { ar: 'تفريغ هواء', en: 'Vacuum' },
  none: { ar: 'بدون تغليف', en: 'No packaging' },
};
