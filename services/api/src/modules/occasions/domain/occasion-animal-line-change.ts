import type { OccasionAnimalLineChange } from './occasion-animal-line-change.type';
import type { OccasionLinkedAnimal } from './occasion-linked-animal.type';
import type { OccasionRequestLine } from './occasion-request-line.type';
import { Money } from '@common/money/money';

/**
 * The linked animal is quoted as a line of its own (animals.md §4.4, P5U2-1): its product
 * and size, quantity 1, at its agreed price, no cut, packaging, exclusion or dish (it is
 * the customer's own animal), marked `names.reservedAnimalId`. The admin's carcass price
 * is for the customer's lines only. Added once; a line of an animal no longer linked (it
 * was released when the request expired) is removed.
 */
export function occasionAnimalLineChange(
  lines: readonly OccasionRequestLine[],
  animal: OccasionLinkedAnimal | null,
): OccasionAnimalLineChange {
  const removeLineIds = lines
    .filter(
      (line) =>
        line.names.reservedAnimalId !== undefined &&
        line.names.reservedAnimalId !== animal?.id,
    )
    .map((line) => line.id);
  const present =
    animal !== null &&
    lines.some((line) => line.names.reservedAnimalId === animal.id);
  return {
    removeLineIds,
    add:
      animal === null || present
        ? null
        : {
            productId: animal.product.id,
            sizeId: animal.size.id,
            quantity: 1,
            cuttingStyleId: null,
            packaging: null,
            exclusionItemIds: [],
            cookDishId: null,
            estimateUnit: animal.agreedPrice,
            unit: animal.agreedPrice,
            cookExtraPerUnit: Money.zero(),
            names: {
              name: animal.product.name,
              imageUrl: animal.product.imageUrl,
              size: {
                id: animal.size.id,
                approxWeightGrams: animal.size.approxWeightGrams,
                tag: animal.size.tag,
              },
              cutting: null,
              exclusions: [],
              cookDish: null,
              reservedAnimalId: animal.id,
            },
          },
  };
}
