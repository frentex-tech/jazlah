import type { Cart } from './cart.entity';
import { orderTypesOf } from './order-types-of';
import type { ProductOrderType } from './product-order-type.type';

const line = (productOrderType: ProductOrderType, cookDishId: string | null) =>
  ({
    choice: { cookDishId },
    display: { productOrderType },
  }) as unknown as Cart['lines'][number];

describe('orderTypesOf', () => {
  it('is empty for an empty cart', () => {
    expect(orderTypesOf({ lines: [] })).toEqual([]);
  });

  it('reads each line: Adha stays adha even cooked, a cook dish is cooked, else the product type', () => {
    expect(
      orderTypesOf({
        lines: [
          line('adha', 'd1'),
          line('ready_meat', 'd1'),
          line('cooked', null),
          line('ready_meat', null),
        ],
      }),
    ).toEqual(['adha', 'cooked', 'ready_meat']);
  });
});
