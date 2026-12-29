import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { cancelOccasionRequest } from '../domain/cancel-occasion-request';
import { isOccasionOrderCancellable } from '../domain/is-occasion-order-cancellable';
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
  OCCASION_OPERATIONS,
  type OccasionOperationsSource,
} from '../domain/ports/occasion-operations.port';
import {
  OCCASION_ORDER_DESK,
  type OccasionOrderDesk,
} from '../domain/ports/occasion-order-desk.port';
import {
  OCCASION_ORDERS,
  type OccasionOrders,
} from '../domain/ports/occasion-orders.port';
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
import { lockRequestAndOrder } from './lock-request-and-order';
import type { OccasionView } from './occasion-view.type';

const OPERATION = 'occasion-cancel';
/** The order history's note when the customer gave no reason. */
const NO_REASON = 'occasion_cancelled';

/**
 * The customer cancels a request (contract §3, §5.1) → `cancelled` (`cancelledBy:
 * customer`). Unpaid (`needs_quote`, `quoted`, `accepted`, `expired`): nothing to refund;
 * an order waiting for its first payment is cancelled with it (`cancelUnpaid`), an
 * expired request's order already was. Paid (`deposit_paid`, `scheduled`), while the order
 * is `new` or `confirmed`: the order is cancelled through the refunds module with
 * everything paid refunded (`refundTo`, `card` by default); from `preparing` on
 * CANCEL_NOT_ALLOWED. Any other status is
 * OCCASION_ACTION_NOT_ALLOWED; NOT_FOUND for none or another customer's. Under the
 * order's then the request's lock (`lockRequestAndOrder`), in one transaction keyed by the customer and
 * `Idempotency-Key`: a repeat with the same body answers the request as it is and
 * refunds once, another body is IDEMPOTENCY_KEY_REUSED, a refusal keeps nothing.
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
    @Inject(OCCASION_ORDERS) private readonly orders: OccasionOrders,
    @Inject(OCCASION_ORDER_DESK)
    private readonly desk: Pick<
      OccasionOrderDesk,
      'cancelForCustomer' | 'cancelUnpaid'
    >,
    @Inject(OCCASION_OPERATIONS)
    private readonly operations: OccasionOperationsSource,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
    @Inject(OCCASION_ANIMAL_RELEASE)
    private readonly release: OccasionAnimalRelease,
  ) {}

  async execute(command: CancelMyOccasionCommand): Promise<OccasionView> {
    const { idempotencyKey, ...body } = command;
    await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${command.userId}:${idempotencyKey}`,
        async () => {
          const found = await this.requests.findForUser(
            command.requestId,
            command.userId,
          );
          const held =
            found === null
              ? null
              : await lockRequestAndOrder(
                  { requests: this.requests, orders: this.orders },
                  found,
                );
          if (held === null) throw new AppError(ErrorCode.NOT_FOUND);
          const { request: locked, order } = held;
          const orderCancellable = isOccasionOrderCancellable(order);
          const paid =
            locked.status === 'deposit_paid' || locked.status === 'scheduled';
          if (paid && !orderCancellable)
            throw new AppError(ErrorCode.CANCEL_NOT_ALLOWED);
          const { request, event } = cancelOccasionRequest(
            locked,
            command.reason,
            this.clock.now(),
            { orderCancellable, codBalance: false },
          );
          if (order?.status === 'pending_payment')
            await this.desk.cancelUnpaid(order.id);
          else if (paid && order !== null)
            await this.desk.cancelForCustomer({
              orderId: order.id,
              userId: command.userId,
              note: command.reason ?? NO_REASON,
              refundTo: command.refundTo ?? 'card',
              idempotencyKey,
            });
          await this.requests.save(request, [event]);
          await this.release.release(request.id);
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
      {
        pickupPoints: this.pickupPoints,
        names: this.names,
        linkedAnimals: this.linkedAnimals,
        orders: this.orders,
        operations: this.operations,
      },
      request,
      this.clock.now(),
    );
  }
}
