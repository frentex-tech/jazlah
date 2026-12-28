import { Inject, Injectable, Logger } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { ProviderStatus } from '@integrations/payments';
import {
  PAYMENT_REPOSITORY,
  type AnimalPaymentStatus,
  type PaymentAttempt,
  type PaymentEventRecord,
  type PaymentRepository,
} from '@modules/payments';
import {
  ANIMAL_NOTICES,
  type AnimalNotices,
} from '../domain/ports/animal-notices.port';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import { ANIMAL_DEPOSIT_REFUND_TOPIC } from './animal-deposit-refund-topic.constants';
import { cancelOpenAnimalDepositPayments } from './cancel-open-animal-deposit-payments';

/**
 * Applies a verified provider status to an animal's deposit payment (the payments webhook,
 * keyed by its event, or the pay retry's settle), locking the animal, then the payment:
 * - **captured** while the animal is `reserved`: `deposit_paid` (`depositCaptured`, the
 *   method of the payment), `animal_deposit_paid`, and any other open attempt cancelled.
 *   Otherwise (cancelled, expired, or already paid by another attempt) it is a late
 *   capture: a pending full refund (`refunds`, `late_capture`) and an outbox message on
 *   `payments.animal-deposit-refund`, sent by the deposit job; audited
 *   `payments.payment.late_captured`.
 * - **failed / cancelled**: the open payment moves; the animal stays `reserved`.
 * A repeat of an event changes nothing (`runOnce`; and a captured payment is not moved again).
 */
@Injectable()
export class ApplyAnimalDepositPaymentStatusUseCase implements AnimalPaymentStatus {
  private readonly logger = new Logger(
    ApplyAnimalDepositPaymentStatusUseCase.name,
  );

  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'lockForWrite' | 'save'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      | 'listOfReservedAnimal'
      | 'lockForWrite'
      | 'move'
      | 'recordEvent'
      | 'startRefund'
      | 'lateRefundOf'
    >,
    @Inject(ANIMAL_NOTICES) private readonly notices: AnimalNotices,
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    attempt: PaymentAttempt,
    status: ProviderStatus,
    event?: PaymentEventRecord,
  ): Promise<void> {
    await this.transactions.run(() => {
      const work = () => this.apply(attempt, status, event);
      return event === undefined
        ? work()
        : this.idempotency.runOnce(
            'payment-webhook',
            `${event.provider}:${event.eventId}`,
            work,
          );
    });
  }

  private async apply(
    attempt: PaymentAttempt,
    status: ProviderStatus,
    event?: PaymentEventRecord,
  ): Promise<boolean> {
    const animalId = attempt.reservedAnimalId;
    if (animalId === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    const animal = await this.animals.lockForWrite(animalId);
    const payment = await this.payments.lockForWrite(attempt.id);
    if (
      animal === null ||
      payment === null ||
      payment.reservedAnimalId !== animalId ||
      payment.provider !== attempt.provider
    ) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    if (
      !status.amount.equals(payment.amount) ||
      (payment.providerRef !== null &&
        status.providerRef !== payment.providerRef)
    ) {
      this.logger.warn(
        { animalId, paymentId: payment.id },
        'Payment status disagrees with attempt',
      );
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    }
    if (event !== undefined) await this.payments.recordEvent(event);
    if (
      status.status === 'captured' &&
      payment.status !== 'captured' &&
      payment.status !== 'refunded'
    ) {
      await this.payments.move(payment, 'captured');
      if (animal.status === 'reserved') {
        const paid = await this.animals.save(
          ReservedAnimalStateMachine.depositCaptured(
            animal,
            payment.method,
            this.clock.now(),
          ),
        );
        await cancelOpenAnimalDepositPayments(this.payments, animalId);
        await this.notices.depositPaid(paid);
        return true;
      }
      if ((await this.payments.lateRefundOf(payment.id)) === null) {
        await this.payments.startRefund(payment, 'late_capture');
        await this.outbox.write(
          `animal-deposit-refund:${payment.id}`,
          ANIMAL_DEPOSIT_REFUND_TOPIC,
          { paymentId: payment.id, animalId, kind: 'late' },
        );
      }
      await this.audit.write({
        actorId: null,
        action: 'payments.payment.late_captured',
        entity: 'payment',
        entityId: payment.id,
        metadata: { reservedAnimalId: animalId },
      });
      this.logger.error(
        { animalId, paymentId: payment.id },
        'Late animal deposit capture',
      );
      return true;
    }
    if (
      (status.status === 'failed' || status.status === 'cancelled') &&
      payment.status === 'initiated'
    ) {
      await this.payments.move(payment, status.status);
    }
    return true;
  }
}
