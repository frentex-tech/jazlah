import { Money } from '@common/money/money';
import { cookedLineFulfilment } from '../cooked-line-fulfilment';
import type { LineChoice } from '../line-choice.type';
import type { LineFulfilment } from '../line-fulfilment.type';
import type { LineQuote } from '../line-quote.type';
import type { LineRefusal } from '../line-refusal.type';
import type { ProductOrderType } from '../product-order-type.type';
import type { CartCatalog } from '../ports/cart-catalog.port';

/** One product the fake catalog prices: its store, unit price and any refusals. */
type FakeProduct = {
  vendorId: string;
  categoryId: string;
  unitPriceHalalas: number;
  refusals: LineRefusal[];
  fulfilment: LineFulfilment;
  orderType: ProductOrderType;
  /** The cook extra per unit (halalas) by dish id; another dish is OPTION_NOT_IN_PRODUCT. */
  cookOptions: Record<string, number>;
};

/**
 * CartCatalog in memory: products a test sets by id; an unknown product is
 * PRODUCT_UNAVAILABLE. As the catalog adapter, a cook line is delivered only.
 */
export class FakeCartCatalog implements CartCatalog {
  readonly products = new Map<string, FakeProduct>();

  set(productId: string, product: Partial<FakeProduct>): void {
    this.products.set(productId, {
      vendorId: 'vendor-1',
      categoryId: 'category-1',
      unitPriceHalalas: 10_000,
      refusals: [],
      fulfilment: 'both',
      orderType: 'ready_meat',
      cookOptions: {},
      ...this.products.get(productId),
      ...product,
    });
  }

  quote(
    items: readonly Readonly<LineChoice & { quantity: number }>[],
  ): Promise<LineQuote[]> {
    return Promise.resolve(
      items.map((item) => {
        const product = this.products.get(item.productId);
        if (product === undefined) {
          return {
            unitPrice: Money.zero(),
            refusals: ['PRODUCT_UNAVAILABLE'],
            vendorId: null,
            categoryId: null,
            display: null,
            imageUrl: null,
            fulfilment: null,
          };
        }
        const cookExtra =
          item.cookDishId === null ? 0 : product.cookOptions[item.cookDishId];
        const refusals: LineRefusal[] =
          cookExtra === undefined
            ? [...product.refusals, 'OPTION_NOT_IN_PRODUCT']
            : product.refusals;
        return {
          unitPrice:
            refusals.length === 0
              ? Money.of(product.unitPriceHalalas + (cookExtra ?? 0))
              : Money.zero(),
          refusals,
          vendorId: product.vendorId,
          categoryId: product.categoryId,
          display: {
            vendorName: { ar: product.vendorId, en: product.vendorId },
            name: { ar: item.productId, en: item.productId },
            size: { id: item.sizeId, approxWeightGrams: 1000, tag: null },
            cutting: null,
            exclusions: [],
            cook:
              item.cookDishId === null || cookExtra === undefined
                ? null
                : {
                    id: item.cookDishId,
                    name: { ar: item.cookDishId, en: item.cookDishId },
                  },
            dish: null,
            productOrderType: product.orderType,
          },
          imageUrl: null,
          fulfilment: cookedLineFulfilment(product.fulfilment, item.cookDishId),
        };
      }),
    );
  }
}
