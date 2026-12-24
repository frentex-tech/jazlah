import type { PricedCartLine } from '@modules/cart';
import { cookedDishOf } from './cooked-dish-of';

function line(
  cookDishId: string | null,
  dish: { id: string; name: { ar: string; en: string } } | null,
): PricedCartLine {
  // A unit test's partial double: only the fields cookedDishOf reads.
  return {
    line: { choice: { cookDishId }, quantity: 3 },
    display: { dish },
  } as unknown as PricedCartLine;
}

describe('cookedDishOf', () => {
  const mandi = { id: 'dish-2', name: { ar: 'مندي', en: 'Mandi' } };

  it('reads a cook option’s dish', () => {
    expect(cookedDishOf(line('dish-1', null))).toEqual([
      { dishId: 'dish-1', quantity: 3 },
    ]);
  });

  it('reads a cooked product’s own dish (D-7)', () => {
    expect(cookedDishOf(line(null, mandi))).toEqual([
      { dishId: 'dish-2', quantity: 3 },
    ]);
  });

  it('has none for a line that is not cooked', () => {
    expect(cookedDishOf(line(null, null))).toEqual([]);
  });
});
