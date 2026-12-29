import { Inject, Injectable } from '@nestjs/common';
import {
  OCCASION_LINKED_ANIMALS,
  type OccasionLinkedAnimals,
} from '../domain/ports/occasion-linked-animals.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';

/**
 * The ids of a customer's requests an animal may link to (animals.md §4.4, A2): `needs_quote`
 * with no animal linked yet, oldest first. The visits module offers `link_occasion` while
 * there is one. Reads only.
 */
@Injectable()
export class ListLinkableOccasionRequestsUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'listNeedsQuoteIdsOf'
    >,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
  ) {}

  async execute(userId: string): Promise<string[]> {
    const ids = await this.requests.listNeedsQuoteIdsOf(userId);
    const animals = await Promise.all(
      ids.map((id) => this.linkedAnimals.findForRequest(id)),
    );
    return ids.filter((_, index) => animals[index] === null);
  }
}
