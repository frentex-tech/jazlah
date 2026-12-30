import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { OccasionLinkRefusal } from '../domain/occasion-link-refusal.type';
import {
  OCCASION_LINKED_ANIMALS,
  type OccasionLinkedAnimals,
} from '../domain/ports/occasion-linked-animals.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';

/**
 * Locks a customer's request for an animal to link to it (animals.md §4.4), inside the
 * caller's transaction and before the animal's lock (the request, then the animal, as every
 * occasion end releasing an animal takes them). NOT_FOUND for none or another customer's.
 * Answers null when it may take the animal, else why not: `occasion_not_open` unless
 * `needs_quote` (A2), `occasion_cooked` for a request with a cooked line (no kitchen flow
 * cooks the customer's own animal yet), `occasion_has_animal` when one is linked already. The caller links
 * the animal before the commit.
 */
@Injectable()
export class LockOccasionRequestForLinkUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'findForUser' | 'lockForWrite'
    >,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
  ) {}

  async execute(
    userId: string,
    requestId: string,
  ): Promise<OccasionLinkRefusal | null> {
    const owned = await this.requests.findForUser(requestId, userId);
    const locked =
      owned === null ? null : await this.requests.lockForWrite(owned.id);
    if (locked === null) throw new AppError(ErrorCode.NOT_FOUND);
    if (locked.status !== 'needs_quote') return 'occasion_not_open';
    if (locked.lines.some((line) => line.cookDishId !== null))
      return 'occasion_cooked';
    if ((await this.linkedAnimals.findForRequest(locked.id)) !== null)
      return 'occasion_has_animal';
    return null;
  }
}
