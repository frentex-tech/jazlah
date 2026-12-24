import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { OccasionPaymentStatus, PaymentAttempt } from '@modules/payments';
import { captureOccasionPayment } from '../domain/capture-occasion-payment';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import {
  OCCASION_SETTINGS,
  type OccasionSettingsRepository,
} from '../domain/ports/occasion-settings.repository.port';

/**
 * `OCCASION_PAYMENT_STATUS` (contract §6.1): a payment with an occasion part was
 * captured, inside the capture's transaction, after the order moved. Under the request's
 * lock (found by the order): the deposit → `deposit_paid` (`scheduled` with no balance),
 * the balance due at 00:00 Riyadh on the event day less `balanceDueDaysBefore` (or now
 * when that is past); the full amount or the balance → `scheduled`. A repeat, or a
 * capture for a request that ended, changes nothing (`captureOccasionPayment`).
 */
@Injectable()
export class ApplyOccasionPaymentCaptureUseCase implements OccasionPaymentStatus {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'lockForOrder' | 'save'
    >,
    @Inject(OCCASION_SETTINGS)
    private readonly settings: Pick<OccasionSettingsRepository, 'get'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async captured(payment: PaymentAttempt): Promise<void> {
    if (payment.orderId === null || payment.occasionPart === undefined) return;
    const request = await this.requests.lockForOrder(payment.orderId);
    if (request === null) return;
    const { balanceDueDaysBefore } = await this.settings.get();
    const dueAt = RiyadhCalendar.startOf(
      RiyadhCalendar.addDays(request.eventDate, -balanceDueDaysBefore),
    );
    const moved = captureOccasionPayment(
      request,
      payment.occasionPart,
      this.clock.now(),
      dueAt,
    );
    if (moved !== null) await this.requests.save(moved.request, [moved.event]);
  }
}
