import type { Money } from '@common/money/money';
import type { NewOccasionRequestLine } from './new-occasion-request-line.type';

/** What a price is made of: the lines at their `unit` price, services and delivery. */
export type OccasionPricingInput = Readonly<{
  lines: readonly Pick<
    NewOccasionRequestLine,
    'quantity' | 'unit' | 'cookExtraPerUnit' | 'names'
  >[];
  services: Money;
  delivery: Money;
}>;
