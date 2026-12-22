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
  CHARITY_CONTRIBUTIONS,
  type CharityContributionRepository,
} from '../domain/ports/charity-contribution.repository.port';
import type { CharityPaymentView } from './charity-payment-view.type';

/**
 * The provider's hosted page for a contribution's pending payment, as orders open theirs
 * (`EnsurePaymentSessionUseCase`): asks the provider first (by our payment id) so a
 * retry reuses the page it already made, then keeps the page on the payment under the
 * contribution's lock while its hold lasts. Null when the payment is not pending, the
 * hold ended, no public base URL is configured, or the provider is unavailable (the
 * customer retries). The app's return URL is
 * `/v1/webhooks/payments/<provider>/return/charity/<contributionId>`; the app watches for it
 * and asks the API for the outcome, so nothing serves it. For web (`webLocale` set), the
 * return URL is `/v1/webhooks/payments/<provider>/return/charity/<contributionId>/web/<locale>`,
 * which redirects the browser back to the storefront result page.
 */
@Injectable()
export class OpenCharityPaymentSessionUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'lockForWrite' | 'storeIntent'
    >,
    @Inject(CHARITY_CONTRIBUTIONS)
    private readonly contributions: Pick<
      CharityContributionRepository,
      'lockContribution'
    >,
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly providers: PaymentProviderService,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  async execute(
    payment: PaymentAttempt,
    lang: Language,
    webLocale?: Language,
  ): Promise<CharityPaymentView['nextAction']> {
    const base = this.config.publicBaseUrl;
    const contributionId = payment.charityContributionId;
    if (payment.status !== 'initiated' || base === undefined) return null;
    if (contributionId === null) throw new AppError(ErrorCode.NOT_FOUND);
    if (payment.webLocale !== webLocale)
      throw new AppError(ErrorCode.PAYMENT_IN_PROGRESS, {
        details: { paymentId: payment.id },
      });
    const returnUrl = new URL(
      `/v1/webhooks/payments/${payment.provider}/return/charity/${contributionId}${webLocale ? `/web/${webLocale}` : ''}`,
      base,
    ).href;
    const intent =
      payment.redirectUrl === null
        ? await this.open(payment, lang, returnUrl, base)
        : null;
    return this.transactions.run(async () => {
      const contribution =
        await this.contributions.lockContribution(contributionId);
      if (
        contribution?.status !== 'pending_payment' ||
        contribution.expiresAt === null ||
        contribution.expiresAt <= this.clock.now()
      )
        return null;
      const current = await this.payments.lockForWrite(payment.id);
      if (current?.status !== 'initiated') return null;
      const redirectUrl = current.redirectUrl ?? intent?.redirectUrl ?? null;
      if (redirectUrl === null) return null;
      if (current.redirectUrl === null && intent !== null) {
        await this.payments.storeIntent(
          payment.id,
          intent.providerRef,
          redirectUrl,
        );
      }
      return { type: 'redirect' as const, redirectUrl, returnUrl };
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
