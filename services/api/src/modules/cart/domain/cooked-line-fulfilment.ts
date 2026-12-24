import type { LineFulfilment } from './line-fulfilment.type';

/**
 * How a line may be fulfilled: its product's way, except that a cooked line (a cook
 * dish) is delivered only (kitchens contract D-2): pickup on it is
 * FULFILMENT_NOT_SUPPORTED wherever the method is checked.
 */
export function cookedLineFulfilment(
  productFulfilment: LineFulfilment,
  cookDishId: string | null,
): LineFulfilment {
  return cookDishId !== null && productFulfilment === 'both'
    ? 'delivery'
    : productFulfilment;
}
