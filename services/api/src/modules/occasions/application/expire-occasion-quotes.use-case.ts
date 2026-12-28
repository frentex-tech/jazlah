import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { OCCASION_EXPIRY_BATCH } from '../domain/occasion-expiry-batch.constants';
import { OCCASION_RELEASE_FROM } from '../domain/occasion-release-from.constants';
import {
  OCCASION_ANIMAL_RELEASE,
  type OccasionAnimalRelease,
} from '../domain/ports/occasion-animal-release.port';
import {
  OCCASION_DAY_BOOKINGS,
  type OccasionDayBookings,
} from '../domain/ports/occasion-day-bookings.port';
import {
  OCCASION_ORDER_DESK,
  type OccasionOrderDesk,
} from '../domain/ports/occasion-order-desk.port';
import {
  OCCASION_ORDERS,
  type OccasionOrders,
} from '../domain/ports/occasion-orders.port';
import {
  OCCASION_NOTICES,
  type OccasionNotices,
} from '../domain/ports/occasion-notices.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import { expireWaitingOccasionOrder } from './expire-waiting-occasion-order';
import { releaseOccasionCarcasses } from './release-occasion-carcasses';

/**
 * The quote-expiry job's body (contract §10; runs whatever the flag): up to one batch of
 * `quoted` or `accepted` requests past `quoteExpiresAt` with no order move to `expired`,
 * each in its own transaction with its timeline row and the `occasion_expired`
 * notification. Then up to one batch of `accepted` requests whose order still waits for
 * the first payment (`expireWaitingOccasionOrder`: the order is cancelled, and left alone
 * while a payment of it is under way). The expiry is a conditional update, so a repeat, a
 * retry or a read that expired it first changes and sends nothing. Last, a safety net
 * for the order subscriber (whose events can be lost): the requests ended with an order
 * cancelled before preparing, event day from today on, give their carcasses back under
 * the subscriber's `runOnce` key, so each order releases once whoever runs first.
 * Returns how many it expired.
 */
@Injectable()
export class ExpireOccasionQuotesUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      | 'listDueForExpiry'
      | 'expireIfDue'
      | 'listOrdersDueForExpiry'
      | 'expireWithOrderIfDue'
      | 'listEndedWithOrder'
      | 'lockForOrder'
    >,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_ORDERS)
    private readonly orders: Pick<OccasionOrders, 'lock' | 'cancelledFrom'>,
    @Inject(OCCASION_ORDER_DESK)
    private readonly desk: Pick<OccasionOrderDesk, 'cancelUnpaid'>,
    @Inject(OCCASION_DAY_BOOKINGS)
    private readonly bookings: Pick<OccasionDayBookings, 'release'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(OCCASION_ANIMAL_RELEASE)
    private readonly release: OccasionAnimalRelease,
  ) {}

  async execute(): Promise<number> {
    const now = this.clock.now();
    const due = await this.requests.listDueForExpiry(
      now,
      OCCASION_EXPIRY_BATCH,
    );
    let expired = 0;
    for (const id of due) {
      const done = await this.transactions.run(async () => {
        const request = await this.requests.expireIfDue(id, now);
        if (request !== null) {
          await this.release.release(request.id);
          await this.notices.expired(request);
        }
        return request !== null;
      });
      if (done) expired += 1;
    }
    const sources = {
      requests: this.requests,
      orders: this.orders,
      desk: this.desk,
      notices: this.notices,
      release: this.release,
    };
    for (const {
      requestId,
      orderId,
    } of await this.requests.listOrdersDueForExpiry(
      now,
      OCCASION_EXPIRY_BATCH,
    )) {
      const done = await this.transactions.run(() =>
        expireWaitingOccasionOrder(sources, requestId, orderId, now),
      );
      if (done !== null) expired += 1;
    }
    await this.releaseCancelled(now);
    return expired;
  }

  // shortcut: one batch from the earliest day, released ones included (runOnce makes them
  // a no-op); a day with more ended requests than a batch needs a "released" column.
  private async releaseCancelled(now: Date): Promise<void> {
    for (const { requestId, orderId } of await this.requests.listEndedWithOrder(
      RiyadhCalendar.dateOf(now),
      OCCASION_EXPIRY_BATCH,
    )) {
      const from = await this.orders.cancelledFrom(orderId);
      if (from === null || !OCCASION_RELEASE_FROM.includes(from)) continue;
      await this.transactions.run(async () => {
        const request = await this.requests.lockForOrder(orderId);
        if (request?.id !== requestId) return;
        await releaseOccasionCarcasses(
          { idempotency: this.idempotency, bookings: this.bookings },
          orderId,
          request,
        );
      });
    }
  }
}
