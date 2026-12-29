import type { OccasionLinkedAnimal } from '../occasion-linked-animal.type';
import type { OccasionAnimalRelease } from '../ports/occasion-animal-release.port';
import type { OccasionLinkedAnimals } from '../ports/occasion-linked-animals.port';

/** The linked animals by request id in memory (unit tests only); `released` lists the requests that released one, in order. */
export class InMemoryOccasionLinkedAnimals
  implements OccasionLinkedAnimals, OccasionAnimalRelease
{
  readonly animals = new Map<string, OccasionLinkedAnimal>();
  readonly released: string[] = [];

  findForRequest(requestId: string): Promise<OccasionLinkedAnimal | null> {
    return Promise.resolve(this.animals.get(requestId) ?? null);
  }

  release(requestId: string): Promise<void> {
    if (this.animals.delete(requestId)) this.released.push(requestId);
    return Promise.resolve();
  }
}
