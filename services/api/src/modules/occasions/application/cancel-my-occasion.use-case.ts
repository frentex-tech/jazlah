import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { cancelOccasionRequest } from '../domain/cancel-occasion-request';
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
import type { CancelMyOccasionCommand } from './cancel-my-occasion-command.type';
import { loadOccasionView } from './load-occasion-view';
import type { OccasionView } from './occasion-view.type';

const OPERATION = 'occasion-cancel';

/**
 * The customer cancels a request (contract §5.1): from `needs_quote`, `quoted`,
 * `accepted` or `expired` with no order, to `cancelled` (`cancelledBy: customer`),
 * nothing to refund. A request with an order is OCCASION_ACTION_NOT_ALLOWED in #121
 * (the paid cancel is #122), as is any other status; NOT_FOUND for none or another
 * customer's. Under the request's row lock, in one transaction keyed by the customer and
 * `Idempotency-Key`, as the order cancel: a repeat with the same body answers the
 * request as it is, another body is IDEMPOTENCY_KEY_REUSED, a refusal keeps nothing.
 */
@Injectable()
export class CancelMyOccasionUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'lockForWrite' | 'save' | 'findForUser'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(OCCASION_ACTOR_NAMES) private readonly names: OccasionActorNames,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(command: CancelMyOccasionCommand): Promise<OccasionView> {
    const { idempotencyKey, ...body } = command;
    await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${command.userId}:${idempotencyKey}`,
        async () => {
          const locked = await this.requests.lockForWrite(command.requestId);
          if (locked?.userId !== command.userId)
            throw new AppError(ErrorCode.NOT_FOUND);
          const { request, event } = cancelOccasionRequest(
            locked,
            command.reason,
            this.clock.now(),
          );
          await this.requests.save(request, [event]);
          return { requestId: request.id };
        },
        hashRequestBody(body),
      ),
    );
    const request = await this.requests.findForUser(
      command.requestId,
      command.userId,
    );
    if (request === null) throw new AppError(ErrorCode.NOT_FOUND);
    return loadOccasionView(
      { pickupPoints: this.pickupPoints, names: this.names },
      request,
      this.clock.now(),
    );
  }
}
