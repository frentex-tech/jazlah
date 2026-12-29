import type { AnimalDepositDeadlines } from '../ports/animal-deposit-deadlines.port';
import type { InMemoryReservedAnimals } from './in-memory-reserved-animals.fake';

/** AnimalDepositDeadlines over the in-memory animals (unit tests only). */
export class InMemoryAnimalDepositDeadlines implements AnimalDepositDeadlines {
  constructor(private readonly store: InMemoryReservedAnimals) {}

  dueForExpiry(now: Date, limit: number): Promise<readonly string[]> {
    return Promise.resolve(
      this.store.animals
        .filter(
          (a) =>
            a.status === 'reserved' &&
            a.depositDueAt !== null &&
            a.depositDueAt.getTime() <= now.getTime(),
        )
        .slice(0, limit)
        .map((a) => a.id),
    );
  }

  dueSoon(from: Date, until: Date, limit: number): Promise<readonly string[]> {
    return Promise.resolve(
      this.store.animals
        .filter(
          (a) =>
            a.status === 'reserved' &&
            a.dueSoonNotifiedAt === null &&
            a.depositDueAt !== null &&
            a.depositDueAt.getTime() > from.getTime() &&
            a.depositDueAt.getTime() <= until.getTime(),
        )
        .slice(0, limit)
        .map((a) => a.id),
    );
  }

  claimDueSoon(animalId: string, now: Date): Promise<boolean> {
    const animal = this.store.animals.find((a) => a.id === animalId);
    if (animal?.status !== 'reserved' || animal.dueSoonNotifiedAt !== null)
      return Promise.resolve(false);
    this.store.animals = this.store.animals.map((a) =>
      a.id === animalId ? { ...a, dueSoonNotifiedAt: now } : a,
    );
    return Promise.resolve(true);
  }
}
