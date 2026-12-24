import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PaymentProviderService } from '@integrations/payments';
import { ApplyPaymentStatusUseCase } from '@modules/orders';
import {
  PAYMENT_REPOSITORY,
  type PaymentAttempt,
  type PaymentRepository,
} from '@modules/payments';
import type { OccasionOrderPayment } from '../domain/occasion-order-payment.type';
import type { OccasionPaymentIntent } from '../domain/occasion-payment-intent.type';
import type { OccasionPaymentNextAction } from '../domain/occasion-payment-next-action.type';
import type { OccasionPaymentStart } from '../domain/occasion-payment-start.type';
import type { OccasionPayments } from '../domain/ports/occasion-payments.port';

/**
 * `OccasionPayments` on the payments module's repository and the payments integration,
 * the session opened as charity's (`OpenCharityPaymentSessionUseCase`): the provider is
 * asked for our payment id first, so a retry reuses its page, then `createIntent`. The
 * return URL is the order's, as `EnsurePaymentSessionUseCase` makes it:
 * `/v1/webhooks/payments/<provider>/return/<orderId>`, plus `/web/<locale>` for the web.
 * A stale attempt is settled as an ordinary order's retry does (`ReconcileOrderPaymentUseCase`):
 * the provider's status applied through `ApplyPaymentStatusUseCase`.
 */
@Injectable()
export class PaymentsOccasionPayments implements OccasionPayments {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'create' | 'find' | 'lockForWrite' | 'move' | 'storeIntent'
    >,
    private readonly providers: PaymentProviderService,
    private readonly apply: ApplyPaymentStatusUseCase,
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
  ) {}

  isAvailable(): boolean {
    return this.providers.activeProvider !== undefined;
  }

  async start(payment: OccasionPaymentStart): Promise<OccasionOrderPayment> {
    const provider = this.providers.activeProvider;
    if (provider === undefined)
      throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
        details: { method: payment.method },
      });
    const created = await this.payments.create(
      {
        orderId: payment.orderId,
        provider,
        method: payment.method,
        amount: payment.amount,
        createdAt: payment.createdAt,
        occasionPart: payment.part,
        ...(payment.webLocale === null ? {} : { webLocale: payment.webLocale }),
      },
      payment.idempotencyKey,
    );
    return toOccasionPayment(created, payment.part);
  }

  async find(paymentId: string): Promise<OccasionOrderPayment | null> {
    const found = await this.payments.find(paymentId);
    return found?.occasionPart === undefined
      ? null
      : toOccasionPayment(found, found.occasionPart);
  }

  async settle(paymentId: string): Promise<boolean> {
    const payment = await this.payments.find(paymentId);
    if (payment?.status !== 'initiated') return true;
    try {
      const status = await this.providers
        .forProvider(payment.provider)
        .getStatus(
          payment.providerRef === null
            ? { merchantReferenceId: payment.id }
            : { providerRef: payment.providerRef },
        );
      if (status !== null) await this.apply.execute(payment, status);
      return true;
    } catch (error) {
      if (
        error instanceof AppError &&
        error.code === ErrorCode.SERVICE_UNAVAILABLE
      )
        return false;
      throw error;
    }
  }

  async cancelStale(paymentId: string): Promise<void> {
    const payment = await this.payments.lockForWrite(paymentId);
    if (payment?.status === 'initiated')
      await this.payments.move(payment, 'cancelled');
  }

  async openIntent(
    paymentId: string,
    lang: 'ar' | 'en',
  ): Promise<OccasionPaymentIntent | null> {
    const base = this.config.publicBaseUrl;
    const payment = await this.payments.find(paymentId);
    if (
      base === undefined ||
      payment?.status !== 'initiated' ||
      payment.orderId === null
    )
      return null;
    const returnUrl = new URL(
      `/v1/webhooks/payments/${payment.provider}/return/${payment.orderId}${payment.webLocale ? `/web/${payment.webLocale}` : ''}`,
      base,
    ).href;
    if (payment.redirectUrl !== null)
      return { providerRef: null, redirectUrl: payment.redirectUrl, returnUrl };
    const provider = this.providers.forProvider(payment.provider);
    try {
      const existing = await provider.getStatus({
        merchantReferenceId: payment.id,
      });
      if (existing !== null)
        return existing.amount.equals(payment.amount) &&
          existing.status === 'initiated' &&
          existing.redirectUrl !== null
          ? {
              providerRef: existing.providerRef,
              redirectUrl: existing.redirectUrl,
              returnUrl,
            }
          : null;
      const intent = await provider.createIntent({
        paymentId: payment.id,
        amount: payment.amount,
        returnUrl,
        callbackUrl: new URL(`/v1/webhooks/payments/${payment.provider}`, base)
          .href,
        lang,
      });
      return { ...intent, returnUrl };
    } catch (error) {
      if (
        error instanceof AppError &&
        error.code === ErrorCode.SERVICE_UNAVAILABLE
      )
        return null;
      throw error;
    }
  }

  async keepIntent(
    paymentId: string,
    intent: OccasionPaymentIntent,
  ): Promise<OccasionPaymentNextAction | null> {
    const current = await this.payments.lockForWrite(paymentId);
    if (current?.status !== 'initiated') return null;
    const redirectUrl = current.redirectUrl ?? intent.redirectUrl;
    if (current.redirectUrl === null && intent.providerRef !== null)
      await this.payments.storeIntent(
        paymentId,
        intent.providerRef,
        redirectUrl,
      );
    return { type: 'redirect', redirectUrl, returnUrl: intent.returnUrl };
  }
}

function toOccasionPayment(
  payment: PaymentAttempt,
  part: OccasionOrderPayment['part'],
): OccasionOrderPayment {
  return {
    id: payment.id,
    part,
    status: payment.status,
    method: payment.method,
    amount: payment.amount,
    createdAt: payment.createdAt,
    late: payment.status === 'refunded',
  };
}
