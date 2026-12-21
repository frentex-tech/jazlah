import type { Money } from '@common/money/money';
import type { ProductPoints } from '../ports/product-points.port';

/** ProductPoints in memory: one point per riyal, rounded down once on the halalas; `shown` switches the `loyalty` flag. */
export class InMemoryProductPoints implements ProductPoints {
  shown = true;

  execute(prices: readonly Money[]): Promise<number[] | null> {
    return Promise.resolve(
      this.shown
        ? prices.map((price) => price.multiplyByFractionDown(1, 100).halalas)
        : null,
    );
  }
}
