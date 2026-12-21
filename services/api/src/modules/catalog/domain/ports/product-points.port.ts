import type { Money } from '@common/money/money';

/** Injection token of the ProductPoints port. */
export const PRODUCT_POINTS = Symbol('PRODUCT_POINTS');

/** The loyalty points a price earns (LOY-API-1): bound by the loyalty module (its ReadPointsToEarnUseCase). */
export interface ProductPoints {
  /** The points each price earns under today's rule, in order; null while the `loyalty` flag is off. */
  execute(prices: readonly Money[]): Promise<number[] | null>;
}
