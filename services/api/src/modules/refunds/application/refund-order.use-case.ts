import { SyncRefundPendingUseCase } from '@modules/orders';
import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { LockOrderUseCase } from '@modules/orders';
import { RecordWalletMovementUseCase } from '@modules/wallet';
import { cardPartsOf } from '../domain/card-parts-of';
import { REFUND_AUDIT } from '../domain/refund-audit-actions.constants';
import type { RefundOrderRequest } from '../domain/refund-order-request.type';
import type { RefundOrderResult } from '../domain/refund-order-result.type';
import { REFUND_WALLET_REFERENCE } from '../domain/refund-wallet-reference.constants';
import {
  REFUND_REPOSITORY,
  type RefundRepository,
} from '../domain/ports/refund.repository.port';
import { ReadRefundableUseCase } from './read-refundable.use-case';
import { writeRefundSucceeded } from './write-refund-succeeded';

/**
 * Refunds part or all of an order to one destination, once per `idempotencyKey` (a
 * repeat answers the first result). Under the order's lock: REFUND_EXCEEDS_PAID
 * (`details.refundableHalalas`) above what can still be refunded there (to the card: what
 * that one payment, `paymentId` or the newest with something left, can take). To the wallet:
 * credited now, in this transaction (`succeeded`). To the card: recorded `pending`, sent
 * by the card-refunds job (`SendCardRefundsUseCase`). Audited when an admin makes it.
 * A refund that succeeds is told to finance and loyalty through the outbox (`writeRefundSucceeded`).
 */
@Injectable()
export class RefundOrderUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(ReadRefundableUseCase)
    private readonly readRefundable: Pick<ReadRefundableUseCase, 'execute'>,
    @Inject(REFUND_REPOSITORY)
    private readonly refunds: Pick<RefundRepository, 'create'>,
    @Inject(RecordWalletMovementUseCase)
    private readonly wallet: Pick<RecordWalletMovementUseCase, 'execute'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
    @Inject(SyncRefundPendingUseCase)
    private readonly refundPending: Pick<SyncRefundPendingUseCase, 'execute'>,
  ) {}

  execute(request: RefundOrderRequest): Promise<RefundOrderResult> {
    if (request.amount.halalas <= 0) {
      throw new RangeError('A refund moves money');
    }
    return this.transactions.run(() =>
      this.idempotency.runOnce('order-refund', request.idempotencyKey, () =>
        this.refund(request),
      ),
    );
  }

  private async refund(
    request: RefundOrderRequest,
  ): Promise<RefundOrderResult> {
    const { amount, actorId, reason } = request;
    const order = await this.lockOrder.execute(request.orderId);
    const refundable = await this.readRefundable.execute(order);
    const toCard = request.destination === 'card';
    const [newest] = cardPartsOf(refundable);
    const part =
      request.paymentId === undefined
        ? newest
        : cardPartsOf(refundable).find(
            (candidate) => candidate.paymentId === request.paymentId,
          );
    const limit = toCard ? (part?.left ?? Money.zero()) : refundable.total;
    if (amount.isGreaterThan(limit)) {
      throw new AppError(ErrorCode.REFUND_EXCEEDS_PAID, {
        details: { refundableHalalas: limit.halalas },
      });
    }
    const refund = await this.refunds.create({
      orderId: order.id,
      userId: order.userId,
      amount,
      destination: toCard ? 'original' : 'wallet',
      status: toCard ? 'pending' : 'succeeded',
      paymentId: toCard ? (part?.paymentId ?? null) : null,
      reason,
      actorId,
    });
    if (!toCard) {
      await this.wallet.execute({
        userId: order.userId,
        kind: 'order_refund',
        amount,
        referenceType: REFUND_WALLET_REFERENCE,
        referenceId: refund.id,
        orderId: order.id,
        actorId,
        note: reason,
      });
      await writeRefundSucceeded(this.outbox, refund);
    }
    if (actorId !== null) {
      await this.audit.write({
        actorId,
        ...REFUND_AUDIT.refundCreated,
        entityId: order.id,
        metadata: {
          refundId: refund.id,
          amountHalalas: amount.halalas,
          destination: refund.destination,
        },
      });
    }
    await this.refundPending.execute(order.id);
    return {
      refundId: refund.id,
      status: refund.status,
      amountHalalas: amount.halalas,
      destination: refund.destination,
    };
  }
}
