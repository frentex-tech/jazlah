import { Money } from '@common/money/money';
import type { OccasionLineChoice } from '../occasion-line-choice.type';
import type { OccasionLineQuote } from '../occasion-line-quote.type';
import type { OccasionCatalog } from '../ports/occasion-catalog.port';
import type { FakeOccasionProduct } from './fake-occasion-product.type';

/** OccasionCatalog from fixed products (unit tests only); an unknown product is PRODUCT_UNAVAILABLE, a dish not among its `cookOptions` COOK_OPTION_INVALID. */
export class FixedOccasionCatalog implements OccasionCatalog {
  readonly calls: (readonly OccasionLineChoice[])[] = [];

  constructor(readonly products: Record<string, FakeOccasionProduct> = {}) {}

  priceLines(
    lines: readonly OccasionLineChoice[],
  ): Promise<OccasionLineQuote[]> {
    this.calls.push(lines);
    return Promise.resolve(
      lines.map((line) => {
        const product = this.products[line.productId];
        const cook =
          line.cookDishId === null
            ? null
            : product?.cookOptions?.[line.cookDishId];
        const refusal =
          product === undefined
            ? 'PRODUCT_UNAVAILABLE'
            : (product.refusal ??
              (cook === undefined ? 'COOK_OPTION_INVALID' : undefined));
        if (product === undefined || refusal !== undefined) {
          return {
            refusal: refusal ?? 'PRODUCT_UNAVAILABLE',
            unit: Money.zero(),
            cookExtra: Money.zero(),
            cuttingStyleId: null,
            packaging: null,
            names: null,
          };
        }
        return {
          refusal: null,
          unit: Money.of(product.unitHalalas),
          cookExtra: Money.of(cook?.extraHalalas ?? 0),
          cuttingStyleId: line.cuttingStyleId ?? product.firstCuttingStyleId,
          packaging: line.packaging ?? product.firstPackaging,
          names: {
            ...product.names,
            cookDish:
              line.cookDishId === null || cook === null || cook === undefined
                ? null
                : { id: line.cookDishId, name: cook.name },
          },
        };
      }),
    );
  }
}
