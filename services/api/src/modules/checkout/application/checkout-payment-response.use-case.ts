import { Inject, Injectable } from '@nestjs/common';
import type { Language } from '@common/i18n/language.type';
import type { ProviderStatus } from '@integrations/payments';
import { EnsurePaymentSessionUseCase, type Order } from '@modules/orders';
import {
  PAYMENT_REPOSITORY,
  type PaymentAttempt,
  type PaymentRepository,
} from '@modules/payments';

@Injectable()
export class CheckoutPaymentResponseUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'latest'>,
    private readonly sessions: EnsurePaymentSessionUseCase,
  ) {}

  async execute(
    order: Order,
    lang: Language,
    attempt?: PaymentAttempt,
    knownStatus?: ProviderStatus | null,
    deferSession = false,
    webLocale?: Language,
  ) {
    const payment =
      attempt ??
      (order.status === 'pending_payment'
        ? await this.payments.latest(order.id)
        : null);
    if (payment === null) return null;
    return {
      id: payment.id,
      method: payment.method,
      status: payment.status,
      amountHalalas: payment.amount.halalas,
      createdAt: payment.createdAt,
      occasionPart: payment.occasionPart ?? null,
      nextAction:
        order.status === 'pending_payment' && !deferSession
          ? await this.sessions.execute(payment, lang, knownStatus, webLocale)
          : null,
    };
  }
}
