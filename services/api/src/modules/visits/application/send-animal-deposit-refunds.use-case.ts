import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { OutboxStore } from '@infra/database/outbox-store';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { ANIMAL_DEPOSIT_REFUND_TOPIC } from './animal-deposit-refund-topic.constants';

const MESSAGE = z.object({
  paymentId: z.string().min(1),
  animalId: z.string().min(1),
  kind: z.enum(['deposit', 'late']),
});

type OutboxRow = Readonly<{ id: string; payload: unknown }>;

/**
 * Sends the deposit refunds waiting on `payments.animal-deposit-refund` (the deposit job,
 * every minute), oldest first. Each is one full provider refund of its payment, safe to
 * repeat (the provider answers a payment already refunded as `refunded`). When the provider
 * confirms: one transaction, under the animal's then the payment's lock, completes the
 * `refunds` row, moves the payment to `refunded` (its ledger entry), marks a vendor-cancel
 * refund `refunded` on the animal (`depositRefunded`) and completes the message. Still with
 * the provider, or unavailable: left for the next pass (the pass goes on, then fails with
 * every retryable error). One that can never go (PAYMENT_NOT_REFUNDABLE, its payment or
 * reference gone, a malformed message) is audited `payments.animal_deposit_refund.failed`,
 * logged and completed, so it stops retrying.
 * shortcut: a refused refund then waits on an operator (no admin screen), add one with #170.
 */
@Injectable()
export class SendAnimalDepositRefundsUseCase {
  private readonly logger = new Logger(SendAnimalDepositRefundsUseCase.name);

  constructor(
    @Inject(OutboxStore)
    private readonly outbox: Readonly<{
      pending(topic: string): Promise<readonly OutboxRow[]>;
      complete(id: string): Promise<void>;
    }>,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'find' | 'lockForWrite' | 'hasPendingRefund' | 'completeRefund' | 'move'
    >,
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'lockForWrite' | 'save'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'forProvider'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(signal?: AbortSignal): Promise<void> {
    const failures: unknown[] = [];
    for (const row of await this.outbox.pending(ANIMAL_DEPOSIT_REFUND_TOPIC)) {
      if (signal?.aborted === true) break;
      try {
        await this.send(row);
      } catch (error) {
        const permanent =
          error instanceof AppError &&
          (error.code === ErrorCode.PAYMENT_NOT_REFUNDABLE ||
            error.code === ErrorCode.NOT_FOUND);
        if (permanent) await this.giveUp(row, error);
        else failures.push(error);
      }
    }
    if (failures.length > 0) {
      throw new AggregateError(failures, 'Animal deposit refunds not sent');
    }
  }

  private async send(row: OutboxRow): Promise<void> {
    const parsed = MESSAGE.safeParse(row.payload);
    if (!parsed.success) throw new AppError(ErrorCode.NOT_FOUND);
    const { paymentId, animalId, kind } = parsed.data;
    const payment = await this.payments.find(paymentId);
    if (payment === null) throw new AppError(ErrorCode.NOT_FOUND);
    if (await this.payments.hasPendingRefund(paymentId)) {
      const provider = this.providers.forProvider(payment.provider);
      const providerRef =
        payment.providerRef ??
        (await provider.getStatus({ merchantReferenceId: paymentId }))
          ?.providerRef;
      if (providerRef === undefined) throw new AppError(ErrorCode.NOT_FOUND);
      const result = await provider.refund(
        paymentId,
        providerRef,
        payment.amount,
      );
      if (result.status !== 'refunded') return;
      await this.finish(row.id, paymentId, animalId, kind, result.providerRef);
      return;
    }
    // Already refunded by an earlier pass that did not complete the message.
    await this.finish(row.id, paymentId, animalId, kind, null);
  }

  private finish(
    rowId: string,
    paymentId: string,
    animalId: string,
    kind: 'deposit' | 'late',
    providerRef: string | null,
  ): Promise<void> {
    return this.transactions.run(async () => {
      const animal = await this.animals.lockForWrite(animalId);
      const payment = await this.payments.lockForWrite(paymentId);
      if (
        providerRef !== null &&
        payment?.status === 'captured' &&
        (await this.payments.hasPendingRefund(paymentId))
      ) {
        await this.payments.completeRefund(paymentId, providerRef);
        await this.payments.move(payment, 'refunded');
      }
      if (
        kind === 'deposit' &&
        animal?.status === 'cancelled' &&
        animal.refundStatus === 'pending'
      ) {
        await this.animals.save(
          ReservedAnimalStateMachine.depositRefunded(animal),
        );
      }
      await this.outbox.complete(rowId);
    });
  }

  private giveUp(row: OutboxRow, error: AppError): Promise<void> {
    this.logger.error(
      { outboxId: row.id, code: error.code },
      'Animal deposit refund refused for good',
    );
    return this.transactions.run(async () => {
      await this.audit.write({
        actorId: null,
        action: 'payments.animal_deposit_refund.failed',
        entity: 'outbox_event',
        entityId: row.id,
        metadata: { code: error.code },
      });
      await this.outbox.complete(row.id);
    });
  }
}
