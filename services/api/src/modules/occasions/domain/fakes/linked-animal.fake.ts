import { Money } from '@common/money/money';
import type { OccasionLinkedAnimal } from '../occasion-linked-animal.type';

/** A linked animal of the occasion kits' product and size (unit tests only): agreed 150,000, with `deposit` and `credit`. */
export function linkedAnimal(
  deposit: number,
  credit: number,
  over: Partial<OccasionLinkedAnimal> = {},
): OccasionLinkedAnimal {
  return {
    id: 'animal-1',
    number: 'AN-000001',
    product: {
      id: 'product-1',
      name: { ar: 'نعيمي', en: 'Naimi' },
      imageUrl: null,
    },
    size: {
      id: 'size-1',
      name: { ar: 'جذع', en: 'Jadha' },
      approxWeightGrams: 12_000,
      tag: { ar: 'جذع', en: 'Jadha' },
    },
    tagNumber: 'SA-1',
    agreedPrice: Money.of(150_000),
    deposit: Money.of(deposit),
    visitFeeCredit: Money.of(credit),
    ...over,
  };
}
