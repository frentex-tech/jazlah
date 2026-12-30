import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  OCCASION_LINKED_ANIMALS,
  type OccasionLinkedAnimals,
} from '../domain/ports/occasion-linked-animals.port';
import {
  OCCASION_ACTOR_NAMES,
  type OccasionActorNames,
} from '../domain/ports/occasion-actor-names.port';
import {
  OCCASION_PICKUP_POINTS,
  type OccasionPickupPoints,
} from '../domain/ports/occasion-pickup-points.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import { requestOccasionChange } from '../domain/request-occasion-change';
import { loadOccasionView } from './load-occasion-view';
import type { OccasionView } from './occasion-view.type';

/**
 * The customer asks for another quote with a note (contract §5.1): from `quoted` or
 * `expired` to `needs_quote` (`reviewReason: change_request`), the quote cleared and kept
 * in the timeline, and the linked animal's line deleted (the next quote adds it back, P5A4-1);
 * another status is OCCASION_ACTION_NOT_ALLOWED; NOT_FOUND for none or
 * another customer's. Under the request's row lock.
 */
@Injectable()
export class RequestOccasionChangeUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'lockForWrite' | 'save' | 'applyAnimalLineChange'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(OCCASION_ACTOR_NAMES) private readonly names: OccasionActorNames,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
  ) {}

  async execute(
    userId: string,
    id: string,
    note: string,
  ): Promise<OccasionView> {
    const changed = await this.transactions.run(async () => {
      const locked = await this.requests.lockForWrite(id);
      if (locked?.userId !== userId) throw new AppError(ErrorCode.NOT_FOUND);
      const { request, event } = requestOccasionChange(
        locked,
        note,
        this.clock.now(),
      );
      const kept = new Set(request.lines.map((line) => line.id));
      const removeLineIds = locked.lines
        .filter((line) => !kept.has(line.id))
        .map((line) => line.id);
      if (removeLineIds.length > 0)
        await this.requests.applyAnimalLineChange(id, {
          removeLineIds,
          add: null,
        });
      return this.requests.save(request, [event]);
    });
    return loadOccasionView(
      {
        pickupPoints: this.pickupPoints,
        names: this.names,
        linkedAnimals: this.linkedAnimals,
      },
      changed,
      this.clock.now(),
    );
  }
}
