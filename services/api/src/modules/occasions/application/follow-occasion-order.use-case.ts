import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { followOccasionOrder } from '../domain/follow-occasion-order';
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
  OCCASION_ORDERS,
  type OccasionOrders,
} from '../domain/ports/occasion-orders.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import type { OccasionOrderChange } from './occasion-order-change.type';
import { releaseOccasionCarcasses } from './release-occasion-carcasses';
import { toOccasionActorType } from './to-occasion-actor-type';

/**
 * The request follows its order (contract §3, §6.4), in one transaction under the
 * request's lock. A cancelled or returned order cancels the request (`cancelledBy` from the order's
 * actor; a vendor is the platform's staff, so `admin`; `cancelReason` the order's, read from
 * the orders module so the event stays ids) and, cancelled before preparing,
 * gives its carcasses back on the event day once (`runOnce` keyed by the order; never
 * below zero). A delivered or collected order fulfils the request. A request already
 * ended (the customer's own cancel, the quote expiry) keeps its status. Idempotent.
 */
@Injectable()
export class FollowOccasionOrderUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'lockForOrder' | 'save'
    >,
    @Inject(OCCASION_DAY_BOOKINGS)
    private readonly bookings: Pick<OccasionDayBookings, 'release'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_ORDERS)
    private readonly orders: Pick<OccasionOrders, 'closeReasonOf'>,
    @Inject(OCCASION_ANIMAL_RELEASE)
    private readonly release: OccasionAnimalRelease,
  ) {}

  execute(change: OccasionOrderChange): Promise<void> {
    return this.transactions.run(async () => {
      const request = await this.requests.lockForOrder(change.orderId);
      if (request === null) return;
      const now = this.clock.now();
      // A returned order ends the request as a cancel does (no status of its own).
      const ended = change.to === 'cancelled' || change.to === 'returned';
      const moved = followOccasionOrder(
        request,
        ended ? 'cancelled' : 'fulfilled',
        toOccasionActorType(change.actorType),
        now,
        ended ? await this.orders.closeReasonOf(change.orderId) : null,
      );
      if (moved !== null)
        await this.requests.save(moved.request, [moved.event]);
      // ASSUMPTION: a cancelled occasion order is "before slaughter" for its animal (C10)
      // unless the animal is already `slaughtered`, which the release leaves alone.
      if (moved !== null && change.to === 'cancelled')
        await this.release.release(request.id);
      if (
        change.to === 'cancelled' &&
        OCCASION_RELEASE_FROM.includes(change.from)
      )
        await releaseOccasionCarcasses(
          { idempotency: this.idempotency, bookings: this.bookings },
          change.orderId,
          request,
        );
    });
  }
}
