import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { LockOrderUseCase } from '@modules/orders';
import type { RefundByChoiceRequest } from '../domain/refund-by-choice-request.type';
import type { RefundOrderResult } from '../domain/refund-order-result.type';
import { splitRefund } from '../domain/split-refund';
import { ReadRefundableUseCase } from './read-refundable.use-case';
import { RefundOrderUseCase } from './refund-order.use-case';

/**
 * Refunds an order by the asker's choice (cancelling, a complaint's resolution): under
 * the order's lock, REFUND_EXCEEDS_PAID (`details.refundableHalalas`) above what can
 * still be refunded; with `card`, the card as far as it takes it and the rest to the
 * wallet. Each part is one `RefundOrderUseCase` keyed `<idempotencyKey>:<destination>`,
 * so a repeat makes nothing twice. Joins the caller's transaction.
 */
@Injectable()
export class RefundOrderByChoiceUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(ReadRefundableUseCase)
    private readonly readRefundable: Pick<ReadRefundableUseCase, 'execute'>,
    @Inject(RefundOrderUseCase)
    private readonly refundOrder: Pick<RefundOrderUseCase, 'execute'>,
  ) {}

  execute(request: RefundByChoiceRequest): Promise<RefundOrderResult[]> {
    return this.transactions.run(async () => {
      const order = await this.lockOrder.execute(request.orderId);
      const refundable = await this.readRefundable.execute(order);
      const amount = request.amount ?? refundable.total;
      if (amount.isGreaterThan(refundable.total)) {
        throw new AppError(ErrorCode.REFUND_EXCEEDS_PAID, {
          details: { refundableHalalas: refundable.total.halalas },
        });
      }
      const parts = splitRefund(amount, refundable, request.choice);
      const results: RefundOrderResult[] = [];
      for (const [destination, part] of [
        ['card', parts.card],
        ['wallet', parts.wallet],
      ] as const) {
        if (part.halalas === 0) continue;
        results.push(
          await this.refundOrder.execute({
            orderId: order.id,
            amount: part,
            destination,
            reason: request.reason,
            actorId: request.actorId,
            idempotencyKey: `${request.idempotencyKey}:${destination}`,
          }),
        );
      }
      return results;
    });
  }
}
