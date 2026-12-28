import { Money } from '@common/money/money';
import type { ReservedAnimal } from './reserved-animal.type';

/** `remainingBeforeFeesHalalas` (animals.md §3.1): agreed − deposit − credit, never below 0; packaging and delivery come on top. */
export function animalRemainingBeforeFees(
  animal: Pick<ReservedAnimal, 'agreedPrice' | 'deposit' | 'visitFeeCredit'>,
): Money {
  const rest = animal.agreedPrice
    .subtract(animal.deposit)
    .subtract(animal.visitFeeCredit);
  return rest.isLessThan(Money.zero()) ? Money.zero() : rest;
}
