import { Money } from '@common/money/money';
import type { OccasionLinkedAnimal } from './occasion-linked-animal.type';

/** What a linked animal already paid toward its occasion: its deposit + visit-fee credit (animals.md §4.4); zero without one. */
export function occasionPrepaid(animal: OccasionLinkedAnimal | null): Money {
  return animal === null
    ? Money.zero()
    : animal.deposit.add(animal.visitFeeCredit);
}
