import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { openOccasionRequest } from '../domain/open-occasion-request';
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
import type { CreateOccasionRequestCommand } from './create-occasion-request-command.type';
import { loadOccasionView } from './load-occasion-view';
import type { OccasionView } from './occasion-view.type';
import { PrepareOccasionDraftUseCase } from './prepare-occasion-draft.use-case';
import { toOccasionRequestDraft } from './to-occasion-request-draft';

const OPERATION = 'occasion-request';

/**
 * A customer sends a request (contract §5.1, `POST`): checked and priced as the estimate
 * is (`PrepareOccasionDraftUseCase`), then decided by the review rule
 * (`openOccasionRequest`: `quoted` at the estimate, or `needs_quote`) and stored, in one
 * transaction keyed by the customer and `Idempotency-Key`: a repeat with the same body
 * answers the first request (its checks are not run again), another body is
 * IDEMPOTENCY_KEY_REUSED, and a refusal keeps nothing.
 */
@Injectable()
export class CreateOccasionRequestUseCase {
  constructor(
    @Inject(PrepareOccasionDraftUseCase)
    private readonly prepare: Pick<PrepareOccasionDraftUseCase, 'execute'>,
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'create' | 'findForUser'
    >,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(OCCASION_ACTOR_NAMES) private readonly names: OccasionActorNames,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
  ) {}

  async execute(command: CreateOccasionRequestCommand): Promise<OccasionView> {
    const { idempotencyKey, ...body } = command;
    const { requestId } = await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${command.userId}:${idempotencyKey}`,
        async () => {
          const now = this.clock.now();
          const prepared = await this.prepare.execute(body, now);
          const created = await this.requests.create(
            openOccasionRequest(
              toOccasionRequestDraft(body, prepared),
              prepared.settings,
              now,
            ),
          );
          return { requestId: created.id };
        },
        hashRequestBody(body),
      ),
    );
    const request = await this.requests.findForUser(requestId, command.userId);
    if (request === null) throw new AppError(ErrorCode.NOT_FOUND);
    return loadOccasionView(
      {
        pickupPoints: this.pickupPoints,
        names: this.names,
        linkedAnimals: this.linkedAnimals,
      },
      request,
      this.clock.now(),
    );
  }
}
