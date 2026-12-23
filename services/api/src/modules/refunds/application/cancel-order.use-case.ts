import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  canCancelWithRefund,
  LockOrderUseCase,
  ReadOrderAdhaTermsUseCase,
  TransitionOrderUseCase,
  type Order,
} from '@modules/orders';
import { assertAdhaCancelOpen } from '../domain/assert-adha-cancel-open';
import type { CancelOrderRequest } from '../domain/cancel-order-request.type';
import type { RefundView } from '../domain/refund-view.type';
import { ListOrderRefundsUseCase } from './list-order-refunds.use-case';
import { RefundOrderByChoiceUseCase } from './refund-order-by-choice.use-case';

/**
 * Cancels an order with its refund (CAN-API-1): a customer their own before preparing
 * (else CANCEL_NOT_ALLOWED; another's is NOT_FOUND; an Eid al-Adha order only until its
 * `cancelUntil`, else ADHA_CANCEL_WINDOW_CLOSED), an admin until delivery (else
 * ORDER_TRANSITION_NOT_ALLOWED). In one transaction under the order's lock: the refund
 * (all that is refundable, or an admin's `amount`; REFUND_EXCEEDS_PAID above it), with
 * `card` as far as the card takes it and the rest to the wallet, then the move to
 * cancelled, which frees the day's capacity before preparing; coupon uses of a cancelled
 * order stop counting by themselves. A payment the provider captures after this is
 * refunded whole by the late-capture path. A customer's retry with the same key and body
 * answers the first result; another body is IDEMPOTENCY_KEY_REUSED.
 */
@Injectable()
export class CancelOrderUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(TransitionOrderUseCase)
    private readonly transition: Pick<TransitionOrderUseCase, 'execute'>,
    @Inject(RefundOrderByChoiceUseCase)
    private readonly refundByChoice: Pick<
      RefundOrderByChoiceUseCase,
      'execute'
    >,
    @Inject(ListOrderRefundsUseCase)
    private readonly refunds: Pick<ListOrderRefundsUseCase, 'execute'>,
    @Inject(ReadOrderAdhaTermsUseCase)
    private readonly adhaTerms: Pick<ReadOrderAdhaTermsUseCase, 'execute'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    request: CancelOrderRequest,
  ): Promise<{ order: Order; refunds: RefundView[] }> {
    const { actor, idempotencyKey } = request;
    const bodyHash = hashRequestBody({
      note: request.note,
      refundTo: request.refundTo,
      amount: request.amount?.halalas ?? null,
    });
    const order = await this.transactions.run(async () => {
      if (idempotencyKey === null) {
        await this.cancel(request);
      } else {
        const stored = await this.idempotency.runOnce(
          'cancel-order',
          `${actor.id}:${request.orderId}:${idempotencyKey}`,
          async () => {
            await this.cancel(request);
            return { bodyHash };
          },
        );
        if (stored.bodyHash !== bodyHash)
          throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
      }
      return this.lockOrder.execute(request.orderId);
    });
    return { order, refunds: await this.refunds.execute(order.id) };
  }

  private async cancel(request: CancelOrderRequest): Promise<void> {
    const { actor } = request;
    const order = await this.lockOrder.execute(request.orderId);
    if (actor.type === 'customer' && order.userId !== actor.id) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    if (!canCancelWithRefund(order, actor.type)) {
      throw actor.type === 'customer'
        ? new AppError(ErrorCode.CANCEL_NOT_ALLOWED)
        : new AppError(ErrorCode.ORDER_TRANSITION_NOT_ALLOWED, {
            details: { from: order.status, to: 'cancelled' },
          });
    }
    if (actor.type === 'customer')
      assertAdhaCancelOpen(
        await this.adhaTerms.execute(order),
        this.clock.now(),
      );
    await this.refundByChoice.execute({
      orderId: order.id,
      amount: request.amount,
      choice: request.refundTo,
      reason: request.note,
      actorId: actor.type === 'admin' ? actor.id : null,
      idempotencyKey: `cancel:${order.id}`,
    });
    await this.transition.execute(
      order.id,
      'cancelled',
      actor,
      request.note,
      undefined,
      true,
    );
  }
}
