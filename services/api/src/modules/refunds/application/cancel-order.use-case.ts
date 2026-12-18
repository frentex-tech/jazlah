import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  canCancelWithRefund,
  LockOrderUseCase,
  TransitionOrderUseCase,
  type Order,
} from '@modules/orders';
import type { CancelOrderRequest } from '../domain/cancel-order-request.type';
import type { RefundRecord } from '../domain/refund-record.type';
import { splitRefund } from '../domain/split-refund';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';
import { ReadRefundableUseCase } from './read-refundable.use-case';
import { RefundOrderUseCase } from './refund-order.use-case';

/**
 * Cancels an order with its refund (CAN-API-1): a customer their own before preparing
 * (else CANCEL_NOT_ALLOWED; another's is NOT_FOUND), an admin until delivery (else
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
    @Inject(ReadRefundableUseCase)
    private readonly readRefundable: Pick<ReadRefundableUseCase, 'execute'>,
    @Inject(RefundOrderUseCase)
    private readonly refundOrder: Pick<RefundOrderUseCase, 'execute'>,
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'listOf'>,
  ) {}

  async execute(
    request: CancelOrderRequest,
  ): Promise<{ order: Order; refunds: RefundRecord[] }> {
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
    return { order, refunds: await this.refunds.listOf(order.id) };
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
    const refundable = await this.readRefundable.execute(order);
    const amount = request.amount ?? refundable.total;
    if (amount.isGreaterThan(refundable.total)) {
      throw new AppError(ErrorCode.REFUND_EXCEEDS_PAID, {
        details: { refundableHalalas: refundable.total.halalas },
      });
    }
    const parts = splitRefund(amount, refundable, request.refundTo);
    for (const [destination, part] of [
      ['card', parts.card],
      ['wallet', parts.wallet],
    ] as const) {
      if (part.halalas === 0) continue;
      await this.refundOrder.execute({
        orderId: order.id,
        amount: part,
        destination,
        reason: request.note,
        actorId: actor.type === 'admin' ? actor.id : null,
        idempotencyKey: `cancel:${order.id}:${destination}`,
      });
    }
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
