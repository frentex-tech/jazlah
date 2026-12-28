import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { acceptOccasionQuote } from '../domain/accept-occasion-quote';
import {
  OCCASION_ANIMAL_RELEASE,
  type OccasionAnimalRelease,
} from '../domain/ports/occasion-animal-release.port';
import {
  OCCASION_LINKED_ANIMALS,
  type OccasionLinkedAnimals,
} from '../domain/ports/occasion-linked-animals.port';
import {
  OCCASION_ACTOR_NAMES,
  type OccasionActorNames,
} from '../domain/ports/occasion-actor-names.port';
import {
  OCCASION_NOTICES,
  type OccasionNotices,
} from '../domain/ports/occasion-notices.port';
import {
  OCCASION_PICKUP_POINTS,
  type OccasionPickupPoints,
} from '../domain/ports/occasion-pickup-points.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import { expireOccasionOnRead } from './expire-occasion-on-read';
import { loadOccasionView } from './load-occasion-view';
import type { OccasionView } from './occasion-view.type';

/**
 * The customer accepts the quote (contract §5.1): `quoted` → `accepted`. A quote due to
 * expire is expired first, in its own transaction (`expireOccasionOnRead`), so the
 * customer sees `expired` and the answer is OCCASION_QUOTE_EXPIRED (also exactly at
 * `quoteExpiresAt`); another status is OCCASION_ACTION_NOT_ALLOWED; NOT_FOUND for none or
 * another customer's. The accept runs under the request's row lock.
 */
@Injectable()
export class AcceptOccasionQuoteUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      | 'findForUser'
      | 'findForAdmin'
      | 'expireIfDue'
      | 'expireWithOrderIfDue'
      | 'lockForWrite'
      | 'save'
    >,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(OCCASION_ACTOR_NAMES) private readonly names: OccasionActorNames,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
    @Inject(OCCASION_ANIMAL_RELEASE)
    private readonly release: OccasionAnimalRelease,
  ) {}

  async execute(userId: string, id: string): Promise<OccasionView> {
    const found = await this.requests.findForUser(id, userId);
    if (found === null) throw new AppError(ErrorCode.NOT_FOUND);
    await expireOccasionOnRead(
      {
        requests: this.requests,
        notices: this.notices,
        release: this.release,
        transactions: this.transactions,
      },
      found,
      this.clock.now(),
    );
    const accepted = await this.transactions.run(async () => {
      const locked = await this.requests.lockForWrite(id);
      if (locked?.userId !== userId) throw new AppError(ErrorCode.NOT_FOUND);
      const { request, event } = acceptOccasionQuote(locked, this.clock.now());
      return this.requests.save(request, [event]);
    });
    return loadOccasionView(
      {
        pickupPoints: this.pickupPoints,
        names: this.names,
        linkedAnimals: this.linkedAnimals,
      },
      accepted,
      this.clock.now(),
    );
  }
}
