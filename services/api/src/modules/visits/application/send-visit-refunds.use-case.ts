import { Inject, Injectable, Logger } from '@nestjs/common';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  VISIT_REFUND_REQUESTS,
  type VisitRefundRequests,
} from '../domain/ports/visit-refund-requests.port';
import { VisitRefundCompleter } from './visit-refund-completer';

/**
 * The visit refund job's body (visits.md §4.2): each `payments.visit-refund` message asks
 * the provider for the payment's full refund (safe to repeat on our payment id). On
 * success the refund is recorded and the message completed; a refusal leaves it for the
 * next run (the job's cadence is the backoff). A message whose refund is already done or
 * gone is completed. Returns how many refunds went through.
 */
@Injectable()
export class SendVisitRefundsUseCase {
  private readonly logger = new Logger(SendVisitRefundsUseCase.name);

  constructor(
    @Inject(VISIT_REFUND_REQUESTS)
    private readonly requests: VisitRefundRequests,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'find' | 'hasPendingRefund'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'forProvider'>,
    @Inject(VisitRefundCompleter)
    private readonly completer: Pick<VisitRefundCompleter, 'complete'>,
  ) {}

  async execute(signal?: AbortSignal): Promise<number> {
    let refunded = 0;
    for (const request of await this.requests.pending()) {
      if (signal?.aborted) break;
      const payment = await this.payments.find(request.paymentId);
      if (
        payment === null ||
        payment.status !== 'captured' ||
        !(await this.payments.hasPendingRefund(payment.id))
      ) {
        await this.requests.complete(request.id);
        continue;
      }
      try {
        const result = await this.providers
          .forProvider(payment.provider)
          .refund(
            payment.id,
            payment.providerRef ?? payment.id,
            payment.amount,
          );
        if (result.status !== 'refunded') continue;
        await this.completer.complete(payment.id, result.providerRef);
        await this.requests.complete(request.id);
        refunded += 1;
      } catch (error) {
        this.logger.warn(
          { err: error, paymentId: payment.id, bookingId: request.bookingId },
          'Visit refund refused; retrying on the next run',
        );
      }
    }
    return refunded;
  }
}
