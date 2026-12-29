import type { OrderSource } from './order-source.type';

/**
 * `occasion` with an occasion request, `animal` with only a reserved animal, otherwise `cart`
 * (animals.md D2). An occasion's order with a linked animal carries both and is the occasion's.
 */
export function orderSourceOf(order: {
  readonly reservedAnimalId: string | null;
  readonly occasionRequestId: string | null;
}): OrderSource {
  if (order.occasionRequestId !== null) return 'occasion';
  if (order.reservedAnimalId !== null) return 'animal';
  return 'cart';
}
