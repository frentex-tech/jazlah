import { Inject, Injectable, Logger } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { PaymentProviderService } from '@integrations/payments';
import {
  PAYMENT_RECOVERY_REPOSITORY,
  type PaymentAttempt,
  type PaymentRecoveryRepository,
} from '@modules/payments';
import { CANCELLED_PAYMENT_RECHECK } from '../cancelled-payment-recheck.constants';
import { ApplyPaymentStatusUseCase } from './apply-payment-status.use-case';

/**
 * Re-checks recently cancelled ORDER payment attempts that have a provider reference.
 * If the provider reports `captured`, passes the status through `ApplyPaymentStatusUseCase`
 * so existing rules apply (occasion's old attempt -> refunded; ordinary order's old attempt
 * with matching amount -> pays the order). Unpaid, unknown, or errored answers change nothing.
 */
@Injectable()
export class RecheckCancelledPaymentsUseCase {
  private readonly logger = new Logger(RecheckCancelledPaymentsUseCase.name);
  private readonly checkedUntil = new Map<string, number>();

  constructor(
    @Inject(PAYMENT_RECOVERY_REPOSITORY)
    private readonly payments: Pick<
      PaymentRecoveryRepository,
      'listRecentlyCancelledOrderPayments'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'forProvider'>,
    @Inject(ApplyPaymentStatusUseCase)
    private readonly applyOrderStatus: Pick<
      ApplyPaymentStatusUseCase,
      'execute'
    >,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(limit: number, signal?: AbortSignal): Promise<number> {
    const nowMs = this.clock.now().getTime();
    const excludePaymentIds = this.activeExclusions(nowMs);
    const updatedSince = new Date(
      nowMs - CANCELLED_PAYMENT_RECHECK.recentWindowMs,
    );
    const candidates = await this.payments.listRecentlyCancelledOrderPayments(
      updatedSince,
      limit,
      excludePaymentIds,
    );
    let checked = 0;
    for (const attempt of candidates) {
      if (signal?.aborted === true) break;
      if (attempt.orderId === null || attempt.providerRef === null) continue;
      checked += 1;
      await this.recheckOne(attempt, nowMs);
    }
    return checked;
  }

  private async recheckOne(
    attempt: PaymentAttempt,
    nowMs: number,
  ): Promise<void> {
    if (attempt.providerRef === null) return;
    this.checkedUntil.set(
      attempt.id,
      nowMs + CANCELLED_PAYMENT_RECHECK.recheckCooldownMs,
    );
    try {
      const status = await this.providers
        .forProvider(attempt.provider)
        .getStatus({ providerRef: attempt.providerRef });
      if (status !== null && status.status === 'captured') {
        await this.applyOrderStatus.execute(attempt, status);
        this.checkedUntil.delete(attempt.id);
      }
    } catch (error) {
      this.logger.warn(
        {
          paymentId: attempt.id,
          provider: attempt.provider,
          code: error instanceof AppError ? error.code : 'UNKNOWN',
        },
        'Cancelled payment status re-check failed; will retry later',
      );
    }
  }

  private activeExclusions(nowMs: number): string[] {
    const active: string[] = [];
    for (const [paymentId, until] of this.checkedUntil) {
      if (until <= nowMs) {
        this.checkedUntil.delete(paymentId);
      } else {
        active.push(paymentId);
      }
    }
    return active;
  }
}
