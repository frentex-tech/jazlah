import type { Money } from '@common/money/money';

/** One line's part of a price: `unit` × quantity, and the cook extra × quantity. */
export type OccasionLinePrice = Readonly<{ line: Money; cook: Money }>;
