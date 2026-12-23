import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { assertCartIsolation } from './assert-cart-isolation';
import type { CartOrderType } from './cart-order-type.type';

const errorOf = (
  cart: CartOrderType | null,
  line: CartOrderType,
): AppError | null => {
  try {
    assertCartIsolation(cart, line);
    return null;
  } catch (error) {
    if (error instanceof AppError) {
      return error;
    }
    throw error;
  }
};

describe('assertCartIsolation', () => {
  it.each([
    ['ready_meat', 'cooked'],
    ['cooked', 'ready_meat'],
  ] as const)(
    'refuses a %s cart a %s line: COOKING_CART_ISOLATED naming both',
    (cart, line) => {
      const error = errorOf(cart, line);

      expect(error?.code).toBe(ErrorCode.COOKING_CART_ISOLATED);
      expect(error?.details).toEqual({
        cartOrderType: cart,
        productOrderType: line,
      });
    },
  );

  it.each([
    ['ready_meat', 'adha'],
    ['cooked', 'adha'],
    ['adha', 'ready_meat'],
    ['adha', 'cooked'],
  ] as const)(
    'refuses a %s cart a %s line: ADHA_CART_ISOLATED naming both',
    (cart, line) => {
      const error = errorOf(cart, line);

      expect(error?.code).toBe(ErrorCode.ADHA_CART_ISOLATED);
      expect(error?.details).toEqual({
        cartOrderType: cart,
        productOrderType: line,
      });
    },
  );

  it.each([
    [null, 'adha'],
    ['adha', 'adha'],
    [null, 'cooked'],
    [null, 'ready_meat'],
    ['cooked', 'cooked'],
    ['ready_meat', 'ready_meat'],
  ] as const)('lets a %s cart take a %s line', (cart, line) => {
    expect(errorOf(cart, line)).toBeNull();
  });
});
