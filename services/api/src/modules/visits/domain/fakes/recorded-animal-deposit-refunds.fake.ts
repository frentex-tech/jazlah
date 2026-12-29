import type { ReservedAnimal } from '../reserved-animal.type';
import type { AnimalDepositRefunds } from '../ports/animal-deposit-refunds.port';

/** AnimalDepositRefunds that records the animals refunded (unit tests only). */
export class RecordedAnimalDepositRefunds implements AnimalDepositRefunds {
  readonly refunded: string[] = [];

  refund(animal: ReservedAnimal): Promise<void> {
    this.refunded.push(animal.id);
    return Promise.resolve();
  }
}
