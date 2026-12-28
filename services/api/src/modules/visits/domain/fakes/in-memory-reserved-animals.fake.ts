import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewReservedAnimal } from '../new-reserved-animal.type';
import type { ReservedAnimal } from '../reserved-animal.type';
import type { ReservedAnimalListFilter } from '../reserved-animal-list-filter.type';
import type { ReservedAnimalRepository } from '../ports/reserved-animal-repository.port';

/** ReservedAnimalRepository in memory (unit tests only). Numbers start at 1; `locks` lists the ids locked, in order. */
export class InMemoryReservedAnimals implements ReservedAnimalRepository {
  animals: ReservedAnimal[] = [];
  locks: string[] = [];
  private nextNumber = 1;

  create(animal: NewReservedAnimal): Promise<ReservedAnimal> {
    const number = this.nextNumber++;
    const stored: ReservedAnimal = {
      ...animal,
      id: `animal-${number}`,
      number,
      updatedAt: animal.registeredAt,
    };
    this.animals = [...this.animals, stored];
    return Promise.resolve(stored);
  }

  findById(id: string): Promise<ReservedAnimal | null> {
    return Promise.resolve(this.animals.find((a) => a.id === id) ?? null);
  }

  findForUser(id: string, userId: string): Promise<ReservedAnimal | null> {
    return Promise.resolve(
      this.animals.find((a) => a.id === id && a.userId === userId) ?? null,
    );
  }

  findForVendor(id: string, vendorId: string): Promise<ReservedAnimal | null> {
    return Promise.resolve(
      this.animals.find((a) => a.id === id && a.vendorId === vendorId) ?? null,
    );
  }

  lockForWrite(id: string): Promise<ReservedAnimal | null> {
    this.locks.push(id);
    return this.findById(id);
  }

  save(animal: ReservedAnimal): Promise<ReservedAnimal> {
    this.animals = this.animals.map((a) => (a.id === animal.id ? animal : a));
    return Promise.resolve(animal);
  }

  listForUser(
    userId: string,
    filter: ReservedAnimalListFilter,
    page: PageRequest,
  ): Promise<Page<ReservedAnimal>> {
    return Promise.resolve(this.list((a) => a.userId === userId, filter, page));
  }

  listForVendor(
    vendorId: string,
    filter: ReservedAnimalListFilter,
    page: PageRequest,
  ): Promise<Page<ReservedAnimal>> {
    return Promise.resolve(
      this.list((a) => a.vendorId === vendorId, filter, page),
    );
  }

  private list(
    owns: (animal: ReservedAnimal) => boolean,
    filter: ReservedAnimalListFilter,
    page: PageRequest,
  ): Page<ReservedAnimal> {
    const rows = this.animals
      .filter(
        (a) =>
          owns(a) &&
          (filter.status === undefined || a.status === filter.status) &&
          (filter.bookingId === undefined || a.bookingId === filter.bookingId),
      )
      .map((animal) => ({
        createdAt: animal.registeredAt,
        id: animal.id,
        animal,
      }));
    const found = keysetPage(rows, page);
    return {
      items: found.items.map((row) => row.animal),
      nextCursor: found.nextCursor,
    };
  }
}
