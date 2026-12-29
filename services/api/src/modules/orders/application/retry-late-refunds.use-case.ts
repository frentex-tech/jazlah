import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  CHARITY_PAYMENT_STATUS,
  PAYMENT_RECOVERY_REPOSITORY,
  type CharityPaymentStatus,
  type PaymentAttempt,
  type PaymentRecoveryRepository,
} from '@modules/payments';
import { LATE_REFUNDS } from '../late-refunds.constants';
import { ApplyPaymentStatusUseCase } from './apply-payment-status.use-case';

/**
 * Retries pending `refunds` rows of order and charity payments (oldest first, in small
 * batches), reusing each module's `completeLateRefund` logic. Visit and animal payments
 * have their own retry jobs and are never touched here.
 */
@Injectable()
export class RetryLateRefundsUseCase {
  private readonly logger = new Logger(RetryLateRefundsUseCase.name);
  private readonly failedUntil = new Map<string, number>();

  constructor(
    @Inject(PAYMENT_RECOVERY_REPOSITORY)
    private readonly payments: Pick<
      PaymentRecoveryRepository,
      'listPendingLateRefunds'
    >,
    @Inject(ApplyPaymentStatusUseCase)
    private readonly orderStatus: Pick<
      ApplyPaymentStatusUseCase,
      'completeLateRefund'
    >,
    @Inject(CLOCK) private readonly clock: Clock,
    @Optional()
    @Inject(CHARITY_PAYMENT_STATUS)
    private readonly charityStatus?: Pick<
      CharityPaymentStatus,
      'completeLateRefund'
    >,
  ) {}

  async execute(limit: number, signal?: AbortSignal): Promise<number> {
    const nowMs = this.clock.now().getTime();
    const excludePaymentIds = this.activeExclusions(nowMs);
    const createdBefore = new Date(nowMs - LATE_REFUNDS.minAgeMs);
    const pending = await this.payments.listPendingLateRefunds(
      createdBefore,
      limit,
      excludePaymentIds,
    );
    let processed = 0;
    for (const attempt of pending) {
      if (signal?.aborted === true) break;
      if (
        attempt.visitBookingId !== undefined ||
        attempt.reservedAnimalId !== undefined
      ) {
        continue;
      }
      processed += 1;
      await this.retryOne(attempt, nowMs);
    }
    return processed;
  }

  private async retryOne(
    attempt: PaymentAttempt,
    nowMs: number,
  ): Promise<void> {
    if (attempt.providerRef === null) {
      this.logger.warn(
        { paymentId: attempt.id, provider: attempt.provider },
        'Pending late refund has no provider reference',
      );
      this.failedUntil.set(attempt.id, nowMs + LATE_REFUNDS.failureBackoffMs);
      return;
    }
    try {
      if (attempt.orderId !== null) {
        await this.orderStatus.completeLateRefund(attempt, attempt.providerRef);
      } else if (attempt.charityContributionId !== null) {
        if (this.charityStatus === undefined) return;
        await this.charityStatus.completeLateRefund(
          attempt,
          attempt.providerRef,
        );
      }
      this.failedUntil.delete(attempt.id);
    } catch (error) {
      this.failedUntil.set(attempt.id, nowMs + LATE_REFUNDS.failureBackoffMs);
      this.logger.warn(
        {
          paymentId: attempt.id,
          provider: attempt.provider,
          target: attempt.orderId !== null ? 'order' : 'charity',
          code: error instanceof AppError ? error.code : 'UNKNOWN',
        },
        'Late refund retry failed; will retry later',
      );
    }
  }

  private activeExclusions(nowMs: number): string[] {
    const active: string[] = [];
    for (const [paymentId, until] of this.failedUntil) {
      if (until <= nowMs) {
        this.failedUntil.delete(paymentId);
      } else {
        active.push(paymentId);
      }
    }
    return active;
  }
}
