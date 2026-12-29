import { Inject, Injectable, Logger } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  PaymentProviderService,
  type ProviderStatus,
} from '@integrations/payments';
import {
  PAYMENT_REPOSITORY,
  type CharityPaymentStatus,
  type PaymentAttempt,
  type PaymentEventRecord,
  type PaymentRepository,
} from '@modules/payments';
import {
  CHARITY_CONTRIBUTIONS,
  type CharityContributionRepository,
} from '../domain/ports/charity-contribution.repository.port';
import {
  CHARITY_SACRIFICES,
  type CharitySacrificeRepository,
} from '../domain/ports/charity-sacrifice.repository.port';
import {
  CHARITY_SETTINGS,
  type CharitySettingsRepository,
} from '../domain/ports/charity-settings.repository.port';
import {
  CHARITY_BONUS_POINTS,
  type CharityBonusPoints,
} from '../domain/ports/charity-bonus-points.port';
import { remainingShares } from '../domain/remaining-shares';
import { closeSacrificeIfFull } from './close-sacrifice-if-full';

/**
 * Applies a verified provider status to a contribution's payment (from the payments
 * webhook, keyed by the event, or from a read), locking the sacrifice, the contribution,
 * then the payment:
 * - **captured**: the contribution is paid, if its hold is alive or, once it ended, the
 *   shares are still free (taken again). Otherwise (sold to someone else meanwhile, or
 *   the contribution was already paid by another attempt) the capture is refunded after
 *   the commit, as orders refund a late capture, and the contribution stays failed.
 *   A paid contribution earns the loyalty bonus (`charity_contribution`) in the same
 *   transaction. The last paid share makes the sacrifice full; with `autoOpenNext` and nothing else
 *   open, the next one opens from the settings.
 * - **failed / cancelled**: the payment moves and a pending contribution fails, giving its
 *   shares back.
 */
@Injectable()
export class ApplyCharityPaymentStatusUseCase implements CharityPaymentStatus {
  private readonly logger = new Logger(ApplyCharityPaymentStatusUseCase.name);

  constructor(
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: CharitySacrificeRepository,
    @Inject(CHARITY_CONTRIBUTIONS)
    private readonly contributions: CharityContributionRepository,
    @Inject(CHARITY_SETTINGS)
    private readonly settings: CharitySettingsRepository,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      | 'lockForWrite'
      | 'move'
      | 'recordEvent'
      | 'startRefund'
      | 'hasPendingRefund'
      | 'completeRefund'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'forProvider'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CHARITY_BONUS_POINTS) private readonly bonus: CharityBonusPoints,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    attempt: PaymentAttempt,
    status: ProviderStatus,
    event?: PaymentEventRecord,
  ): Promise<void> {
    const refund = await this.transactions.run(() => {
      const work = () => this.apply(attempt, status, event);
      return event === undefined
        ? work()
        : this.idempotency.runOnce(
            'payment-webhook',
            `${event.provider}:${event.eventId}`,
            work,
          );
    });
    if (refund) await this.completeLateRefund(attempt, status.providerRef);
  }

  /** Whether a refund of the attempt is pending. */
  private async apply(
    attempt: PaymentAttempt,
    status: ProviderStatus,
    event?: PaymentEventRecord,
  ): Promise<boolean> {
    const contributionId = attempt.charityContributionId;
    if (contributionId === null) throw new AppError(ErrorCode.NOT_FOUND);
    const known = await this.contributions.findContribution(contributionId);
    if (known === null) throw new AppError(ErrorCode.NOT_FOUND);
    const now = this.clock.now();
    const sacrifice = await this.sacrifices.lockSacrifice(
      known.sacrificeId,
      now,
    );
    const contribution =
      await this.contributions.lockContribution(contributionId);
    const payment = await this.payments.lockForWrite(attempt.id);
    if (
      sacrifice === null ||
      contribution === null ||
      payment === null ||
      payment.charityContributionId !== contributionId ||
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
        { contributionId, paymentId: payment.id },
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
      const held =
        contribution.status === 'pending_payment' &&
        contribution.expiresAt !== null &&
        contribution.expiresAt > now;
      const free =
        contribution.status !== 'paid' &&
        remainingShares(sacrifice) >= contribution.shares;
      if (held || free) {
        await this.contributions.markPaid(contribution.id, now);
        await this.bonus.award(contribution.userId, contribution.id);
        await closeSacrificeIfFull(
          this.sacrifices,
          this.settings,
          sacrifice,
          contribution.shares,
        );
        return false;
      }
      if (contribution.status === 'pending_payment')
        await this.contributions.markFailed(contribution.id);
      await this.payments.startRefund(payment);
      await this.audit.write({
        actorId: null,
        action: 'payments.payment.late_captured',
        entity: 'payment',
        entityId: payment.id,
        metadata: { charityContributionId: contribution.id },
      });
      this.logger.error(
        { contributionId, paymentId: payment.id },
        'Late charity payment capture',
      );
      return true;
    }
    if (
      (status.status === 'failed' || status.status === 'cancelled') &&
      payment.status === 'initiated'
    ) {
      await this.payments.move(payment, status.status);
      if (contribution.status === 'pending_payment')
        await this.contributions.markFailed(contribution.id);
    }
    return this.payments.hasPendingRefund(payment.id);
  }

  /** Completes a pending late-capture refund for a charity payment outside any DB transaction. */
  async completeLateRefund(
    attempt: PaymentAttempt,
    providerRef: string,
  ): Promise<void> {
    if (!(await this.payments.hasPendingRefund(attempt.id))) return;
    const result = await this.providers
      .forProvider(attempt.provider)
      .refund(attempt.id, providerRef, attempt.amount);
    if (result.status !== 'refunded')
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    await this.transactions.run(async () => {
      const payment = await this.payments.lockForWrite(attempt.id);
      if (payment?.status !== 'captured') return;
      await this.payments.completeRefund(payment.id, result.providerRef);
      await this.payments.move(payment, 'refunded');
    });
  }
}
