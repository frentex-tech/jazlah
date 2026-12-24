import type { NewOrderLine } from '@modules/orders';
import type { OccasionRequestLine } from '../domain/occasion-request-line.type';

/**
 * One order item per request line (contract §6.6), the way #126 makes a cooked cart line:
 * the unit price is the quoted price plus the cook extra per animal, and the dish is
 * `cookDishId` with its name in the snapshot (`cook`).
 */
export function toOccasionOrderLine(line: OccasionRequestLine): NewOrderLine {
  const { names } = line;
  return {
    productId: line.productId,
    sizeId: line.sizeId,
    quantity: line.quantity,
    unitPrice: line.unit.add(line.cookExtraPerUnit),
    packaging: line.packaging,
    notes: null,
    cookDishId: line.cookDishId,
    imageUrl: names.imageUrl,
    names: {
      name: names.name,
      size: names.size,
      cutting: names.cutting,
      exclusions: names.exclusions,
      cook: names.cookDish,
      // An occasion line's dish is its cook option's (`cook`); no `cooked` product's own dish.
      dish: null,
    },
  };
}
