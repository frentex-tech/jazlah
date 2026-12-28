import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Language } from '@common/i18n/language.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import {
  PAYMENT_REPOSITORY,
  type PaymentAttempt,
  type PaymentRepository,
} from '@modules/payments';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import { visitPaymentReturnUrl } from './visit-payment-return-url';

/**
 * Opens the provider's hosted page for a booking's pending attempt, as charity opens
 * its own (`OpenCharityPaymentSessionUseCase`): asks the provider first (by our payment
 * id) so a retry reuses the page it made, then keeps the page on the attempt under the
 * booking's lock while its hold lasts. Does nothing when the attempt is not pending, the
 * hold ended, no public base URL is configured or the provider is unavailable (the
 * customer retries with `pay`).
 */
@Injectable()
export class OpenVisitPaymentSessionUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'lockForWrite' | 'storeIntent'
    >,
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<VisitBookingRepository, 'lockForWrite'>,
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'forProvider'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  async execute(payment: PaymentAttempt, lang: Language): Promise<void> {
    const base = this.config.publicBaseUrl;
    const bookingId = payment.visitBookingId;
    if (
      payment.status !== 'initiated' ||
      payment.redirectUrl !== null ||
      base === undefined
    )
      return;
    if (bookingId === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    const returnUrl = visitPaymentReturnUrl(payment, bookingId, base);
    const intent = await this.open(payment, lang, returnUrl, base);
    if (intent === null) return;
    await this.transactions.run(async () => {
      const booking = await this.bookings.lockForWrite(bookingId);
      if (
        booking?.status !== 'pending_payment' ||
        booking.paymentExpiresAt === null ||
        booking.paymentExpiresAt <= this.clock.now()
      )
        return;
      const current = await this.payments.lockForWrite(payment.id);
      if (current?.status !== 'initiated' || current.redirectUrl !== null)
        return;
      await this.payments.storeIntent(
        payment.id,
        intent.providerRef,
        intent.redirectUrl,
      );
    });
  }

  private async open(
    payment: PaymentAttempt,
    lang: Language,
    returnUrl: string,
    base: string,
  ): Promise<Readonly<{ providerRef: string; redirectUrl: string }> | null> {
    const provider = this.providers.forProvider(payment.provider);
    try {
      const existing = await provider.getStatus({
        merchantReferenceId: payment.id,
      });
      if (existing !== null) {
        return existing.amount.equals(payment.amount) &&
          existing.status === 'initiated' &&
          existing.redirectUrl !== null
          ? {
              providerRef: existing.providerRef,
              redirectUrl: existing.redirectUrl,
            }
          : null;
      }
      return await provider.createIntent({
        paymentId: payment.id,
        amount: payment.amount,
        returnUrl,
        callbackUrl: new URL(`/v1/webhooks/payments/${payment.provider}`, base)
          .href,
        lang,
      });
    } catch (error) {
      if (
        error instanceof AppError &&
        error.code === ErrorCode.SERVICE_UNAVAILABLE
      )
        return null;
      throw error;
    }
  }
}
