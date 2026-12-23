import { Money } from '@common/money/money';
import type { OccasionLineChoice } from '../occasion-line-choice.type';
import type { OccasionLineQuote } from '../occasion-line-quote.type';
import type { OccasionCatalog } from '../ports/occasion-catalog.port';
import type { FakeOccasionProduct } from './fake-occasion-product.type';

/** OccasionCatalog from fixed products (unit tests only); an unknown product is PRODUCT_UNAVAILABLE. */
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
        if (product === undefined || product.refusal !== undefined) {
          return {
            refusal: product?.refusal ?? 'PRODUCT_UNAVAILABLE',
            unit: Money.zero(),
            cuttingStyleId: null,
            packaging: null,
            names: null,
          };
        }
        return {
          refusal: null,
          unit: Money.of(product.unitHalalas),
          cuttingStyleId: line.cuttingStyleId ?? product.firstCuttingStyleId,
          packaging: line.packaging ?? product.firstPackaging,
          names: product.names,
        };
      }),
    );
  }
}
