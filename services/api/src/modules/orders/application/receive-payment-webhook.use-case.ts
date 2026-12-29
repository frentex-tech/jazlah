import { createHash } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  PaymentProviderService,
  type PaymentWebhookHeaders,
} from '@integrations/payments';
import {
  ANIMAL_PAYMENT_STATUS,
  CHARITY_PAYMENT_STATUS,
  PAYMENT_REPOSITORY,
  VISIT_PAYMENT_STATUS,
  type AnimalPaymentStatus,
  type CharityPaymentStatus,
  type PaymentRepository,
  type VisitPaymentStatus,
} from '@modules/payments';
import { ApplyPaymentStatusUseCase } from './apply-payment-status.use-case';

@Injectable()
export class ReceivePaymentWebhookUseCase {
  private readonly logger = new Logger(ReceivePaymentWebhookUseCase.name);

  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'find' | 'hasPendingRefund' | 'recordEvent'
    >,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly providers: PaymentProviderService,
    private readonly apply: ApplyPaymentStatusUseCase,
    @Inject(CHARITY_PAYMENT_STATUS)
    private readonly applyCharity: CharityPaymentStatus,
    @Inject(ANIMAL_PAYMENT_STATUS)
    private readonly applyAnimal: AnimalPaymentStatus,
    @Inject(VISIT_PAYMENT_STATUS)
    private readonly applyVisit: VisitPaymentStatus,
  ) {}

  async execute(
    name: string,
    headers: PaymentWebhookHeaders,
    rawBody: Buffer,
  ): Promise<void> {
    if (name !== 'fake' && name !== 'geidea')
      throw new AppError(ErrorCode.NOT_FOUND);
    const provider = this.providers.forProvider(name);
    if (!provider.verifyWebhook(headers, rawBody)) {
      this.logger.warn('Rejected payment webhook signature');
      throw new AppError(ErrorCode.UNAUTHORIZED);
    }
    const callback = provider.parseWebhook(rawBody);
    const payment = await this.payments.find(callback.merchantReferenceId);
    if (payment === null || payment.provider !== name)
      throw new AppError(ErrorCode.NOT_FOUND);
    const event = {
      provider: payment.provider,
      eventId: callback.eventId,
      paymentId: payment.id,
      payloadHash: createHash('sha256').update(rawBody).digest('hex'),
      receivedAt: this.clock.now(),
    };
    if (
      callback.status === 'failed' &&
      (payment.status === 'captured' || payment.status === 'refunded')
    ) {
      await this.payments.recordEvent(event);
      this.logger.warn(
        {
          orderId: payment.orderId,
          paymentId: payment.id,
          eventId: event.eventId,
        },
        'Superseded payment failure callback recorded for a terminal attempt',
      );
      return;
    }

    let verified;
    try {
      verified = await this.providers
        .forProvider(payment.provider)
        .getStatus({ providerRef: callback.providerRef });
    } catch (error) {
      this.logger.warn(
        { orderId: payment.orderId, paymentId: payment.id },
        'Payment webhook status unavailable',
      );
      throw error;
    }
    const refundedCapture =
      callback.status === 'captured' &&
      verified?.status === 'refunded' &&
      (payment.status === 'refunded' ||
        (await this.payments.hasPendingRefund(payment.id)));
    if (
      verified === null ||
      (callback.status !== verified.status && !refundedCapture) ||
      !callback.amount.equals(verified.amount) ||
      callback.providerRef !== verified.providerRef
    ) {
      this.logger.warn(
        { orderId: payment.orderId, paymentId: payment.id },
        'Payment webhook status disagrees with attempt',
      );
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    }
    if (payment.charityContributionId !== null)
      await this.applyCharity.execute(payment, verified, event);
    else if (payment.reservedAnimalId !== undefined)
      await this.applyAnimal.execute(payment, verified, event);
    else if (payment.visitBookingId !== undefined)
      await this.applyVisit.execute(payment, verified, event);
    else await this.apply.execute(payment, verified, event);
  }
}
