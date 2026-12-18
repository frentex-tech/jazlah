import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Language } from '@common/i18n/language.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  PaymentProviderService,
  type ProviderStatus,
} from '@integrations/payments';
import {
  PAYMENT_REPOSITORY,
  type PaymentAttempt,
  type PaymentRepository,
} from '@modules/payments';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

@Injectable()
export class EnsurePaymentSessionUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'lockForWrite'>,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'lockForWrite' | 'storeIntent'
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
    knownStatus?: ProviderStatus | null,
    webLocale?: Language,
  ) {
    const base = this.config.publicBaseUrl;
    if (payment.status !== 'initiated' || base === undefined) return null;
    // Only an order's payment opens a session here.
    const orderId = payment.orderId;
    if (orderId === null) throw new AppError(ErrorCode.NOT_FOUND);
    // A placement replay may find a newer attempt opened on another channel.
    if (payment.webLocale !== webLocale)
      throw new AppError(ErrorCode.PAYMENT_IN_PROGRESS, {
        details: { paymentId: payment.id },
      });
    const returnUrl = new URL(
      `/v1/webhooks/payments/${payment.provider}/return/${orderId}${webLocale ? '/web/' + webLocale : ''}`,
      base,
    ).href;
    const intent =
      payment.redirectUrl === null
        ? await this.open(payment, lang, returnUrl, base, knownStatus)
        : null;
    return this.transactions.run(async () => {
      const order = await this.orders.lockForWrite(orderId);
      if (
        order?.status !== 'pending_payment' ||
        order.expiresAt === null ||
        order.expiresAt < this.clock.now()
      )
        return null;
      const current = await this.payments.lockForWrite(payment.id);
      if (current?.status !== 'initiated') return null;
      const redirectUrl = current.redirectUrl ?? intent?.redirectUrl;
      if (redirectUrl === undefined || redirectUrl === null) return null;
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
    knownStatus?: ProviderStatus | null,
  ) {
    const provider = this.providers.forProvider(payment.provider);
    try {
      const existing =
        knownStatus === undefined
          ? await provider.getStatus({
              merchantReferenceId: payment.id,
            })
          : knownStatus;
      if (
        existing !== null &&
        (!existing.amount.equals(payment.amount) ||
          existing.status !== 'initiated' ||
          existing.redirectUrl === null)
      )
        return null;
      return existing === null
        ? await provider.createIntent({
            paymentId: payment.id,
            amount: payment.amount,
            returnUrl,
            callbackUrl: new URL(
              `/v1/webhooks/payments/${payment.provider}`,
              base,
            ).href,
            lang,
          })
        : {
            providerRef: existing.providerRef,
            redirectUrl: existing.redirectUrl,
          };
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
