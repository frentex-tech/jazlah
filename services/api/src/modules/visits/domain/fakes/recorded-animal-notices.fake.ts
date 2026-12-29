import type { ReservedAnimal } from '../reserved-animal.type';
import type { AnimalNotices } from '../ports/animal-notices.port';

/** AnimalNotices that records what was sent (unit tests only). */
export class RecordedAnimalNotices implements AnimalNotices {
  readonly sent: Readonly<{
    kind:
      | 'animal_registered'
      | 'animal_deposit_due_soon'
      | 'animal_deposit_paid'
      | 'animal_deposit_expired'
      | 'animal_cancelled_by_vendor'
      | 'animal_cancelled_by_customer';
    animalId: string;
  }>[] = [];

  registered(animal: ReservedAnimal): Promise<void> {
    return this.record('animal_registered', animal);
  }

  depositDueSoon(animal: ReservedAnimal): Promise<void> {
    return this.record('animal_deposit_due_soon', animal);
  }

  depositPaid(animal: ReservedAnimal): Promise<void> {
    return this.record('animal_deposit_paid', animal);
  }

  depositExpired(animal: ReservedAnimal): Promise<void> {
    return this.record('animal_deposit_expired', animal);
  }

  cancelledByVendor(animal: ReservedAnimal): Promise<void> {
    return this.record('animal_cancelled_by_vendor', animal);
  }

  cancelledByCustomer(animal: ReservedAnimal): Promise<void> {
    return this.record('animal_cancelled_by_customer', animal);
  }

  private record(
    kind: RecordedAnimalNotices['sent'][number]['kind'],
    animal: ReservedAnimal,
  ): Promise<void> {
    this.sent.push({ kind, animalId: animal.id });
    return Promise.resolve();
  }
}
