import type { PricedCartLine } from '@modules/cart';

/**
 * The dish a cart line has cooked, as checkout's kitchen fit reads it (contract
 * kitchens.md D-2, D-7): its cook option's dish, else a `cooked` product's own dish; none
 * for any other line.
 */
export function cookedDishOf({
  line,
  display,
}: PricedCartLine): { dishId: string; quantity: number }[] {
  const dishId = line.choice.cookDishId ?? display.dish?.id ?? null;
  return dishId === null ? [] : [{ dishId, quantity: line.quantity }];
}
