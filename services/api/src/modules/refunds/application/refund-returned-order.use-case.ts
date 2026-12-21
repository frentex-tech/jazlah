import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { LockOrderUseCase, type Order } from '@modules/orders';
import type { RefundReturnedOrderRequest } from '../domain/refund-returned-order-request.type';
import type { RefundView } from '../domain/refund-view.type';
import { ListOrderRefundsUseCase } from './list-order-refunds.use-case';
import { ReadRefundableUseCase } from './read-refundable.use-case';
import { RefundOrderByChoiceUseCase } from './refund-order-by-choice.use-case';

/**
 * An admin refunding what is still held of a finished order: a returned one (QA M-3; its
 * wallet part came back with the return, so what is left is a captured card payment), or
 * a cancelled one while something is left (QA G-2: a partial «إلغاء واسترداد» kept the
 * rest). Under the order's lock, ORDER_NOT_RETURNED (`details.status`) for any other
 * status and for a cancelled order with nothing left, then the refund by choice: REFUND_EXCEEDS_PAID
 * above what can still be refunded (also when nothing is left), the card as far as it takes it and the rest to the
 * wallet, audited and told to finance as every refund. A retry with the same key and
 * body answers the first result; another body is IDEMPOTENCY_KEY_REUSED.
 */
@Injectable()
export class RefundReturnedOrderUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(RefundOrderByChoiceUseCase)
    private readonly refundByChoice: Pick<
      RefundOrderByChoiceUseCase,
      'execute'
    >,
    @Inject(ListOrderRefundsUseCase)
    private readonly refunds: Pick<ListOrderRefundsUseCase, 'execute'>,
    @Inject(ReadRefundableUseCase)
    private readonly readRefundable: Pick<ReadRefundableUseCase, 'execute'>,
  ) {}

  async execute(
    request: RefundReturnedOrderRequest,
  ): Promise<{ order: Order; refunds: RefundView[] }> {
    const { orderId, idempotencyKey } = request;
    const bodyHash = hashRequestBody({
      reason: request.reason,
      refundTo: request.refundTo,
      amount: request.amount?.halalas ?? null,
    });
    const order = await this.transactions.run(async () => {
      const stored = await this.idempotency.runOnce(
        'returned-order-refund',
        `${orderId}:${idempotencyKey}`,
        async () => {
          const locked = await this.lockOrder.execute(orderId);
          if (!(await this.refundsHere(locked))) {
            throw new AppError(ErrorCode.ORDER_NOT_RETURNED, {
              details: { status: locked.status },
            });
          }
          const made = await this.refundByChoice.execute({
            orderId,
            amount: request.amount,
            choice: request.refundTo,
            reason: request.reason,
            actorId: request.actorId,
            idempotencyKey: `returned:${orderId}:${idempotencyKey}`,
          });
          // All of nothing (left out `refundHalalas` with nothing left) refunds nothing.
          if (made.length === 0) {
            throw new AppError(ErrorCode.REFUND_EXCEEDS_PAID, {
              details: { refundableHalalas: 0 },
            });
          }
          return { bodyHash };
        },
      );
      if (stored.bodyHash !== bodyHash)
        throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
      return this.lockOrder.execute(orderId);
    });
    return { order, refunds: await this.refunds.execute(orderId) };
  }

  /** Returned, or cancelled with something still refundable (the order is locked). */
  private async refundsHere(order: Order): Promise<boolean> {
    if (order.status === 'returned') return true;
    return (
      order.status === 'cancelled' &&
      (await this.readRefundable.execute(order)).total.isGreaterThan(
        Money.zero(),
      )
    );
  }
}
