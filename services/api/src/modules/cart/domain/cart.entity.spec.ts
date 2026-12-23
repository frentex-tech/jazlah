import { Money } from '@common/money/money';
import { Cart } from './cart.entity';
import type { LineChoice } from './line-choice.type';
import type { LineDisplay } from './line-display.type';
import type { ProductOrderType } from './product-order-type.type';

const CHOICE: LineChoice = {
  productId: 'p1',
  sizeId: 's1',
  cuttingStyleId: 'c1',
  packaging: 'vacuum',
  exclusionItemIds: ['b', 'a'],
  notes: 'note',
  cookDishId: null,
};
const display = (
  productOrderType: ProductOrderType = 'ready_meat',
): LineDisplay => ({
  vendorName: null,
  name: { ar: 'x', en: 'x' },
  size: { id: 's1', approxWeightGrams: 1000, tag: null },
  cutting: null,
  exclusions: [],
  cook: null,
  productOrderType,
});
const item = (
  choice: Partial<LineChoice> = {},
  type: ProductOrderType = 'ready_meat',
) => ({
  choice: { ...CHOICE, ...choice },
  quantity: 1,
  unitPrice: Money.of(1_000),
  vendorId: 'v1',
  display: display(type),
});

describe('Cart', () => {
  describe('configurationKey', () => {
    it('keeps the key of a line without a cook dish byte-identical to before KIT-API-1', () => {
      expect(Cart.configurationKey(CHOICE)).toBe(
        '["p1","s1","c1","vacuum",["a","b"],"note"]',
      );
    });

    it('adds a cook:<dishId> part only for a cooked line', () => {
      expect(Cart.configurationKey({ ...CHOICE, cookDishId: 'd1' })).toBe(
        '["p1","s1","c1","vacuum",["a","b"],"note","cook:d1"]',
      );
    });
  });

  describe('merge', () => {
    it('replaces a cart of another kind of order, same store, and leaves out guest lines of another kind', () => {
      const cart = Cart.empty('u1');
      cart.add(item(), { replaceCart: false, currentVendorName: null });

      const outcome = cart.merge([
        item({ cookDishId: 'd1' }),
        item({ productId: 'p2' }),
      ]);

      expect(outcome).toEqual({ replaced: true, leftOut: 1 });
      expect(cart.lines.map((line) => line.choice.cookDishId)).toEqual(['d1']);
    });
  });

  describe('add', () => {
    it('lets an Adha line meet another kind (Adha isolation is #131)', () => {
      const cart = Cart.empty('u1');
      cart.add(item({}, 'adha'), {
        replaceCart: false,
        currentVendorName: null,
      });

      expect(() =>
        cart.add(item({ productId: 'p2', cookDishId: 'd1' }), {
          replaceCart: false,
          currentVendorName: null,
        }),
      ).not.toThrow();
    });
  });

  describe('changeQuantity with a cook dish', () => {
    it('refuses a cook dish that would mix cooking and other lines', () => {
      const cart = Cart.restore('c', 'u1', 'v1', [
        { id: 'l1', ...item() },
        { id: 'l2', ...item({ productId: 'p2' }) },
      ]);

      let code: unknown;
      try {
        cart.changeQuantity('l1', 1, Money.of(7_000), display(), 'd1');
      } catch (error) {
        code = (error as { code?: unknown }).code;
      }
      expect(code).toBe('COOKING_CART_ISOLATED');
      expect(cart.lines.map((line) => line.choice.cookDishId)).toEqual([
        null,
        null,
      ]);
    });

    it('cooks a lone line, and folds it into the same choice already cooked', () => {
      const cart = Cart.restore('c', 'u1', 'v1', [
        { id: 'l1', ...item() },
        { id: 'l2', ...item({ cookDishId: 'd1' }) },
      ]);

      cart.changeQuantity('l1', 2, Money.of(7_000), display(), 'd1');

      expect(
        cart.lines.map((line) => [
          line.id,
          line.quantity,
          line.choice.cookDishId,
        ]),
      ).toEqual([['l2', 3, 'd1']]);
    });
  });
});
