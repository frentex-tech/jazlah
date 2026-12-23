import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import { followOccasionOrder } from '../domain/follow-occasion-order';
import type { OccasionActorType } from '../domain/occasion-actor-type.type';
import {
  OCCASION_DAY_BOOKINGS,
  type OccasionDayBookings,
} from '../domain/ports/occasion-day-bookings.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import type { OccasionOrderChange } from './occasion-order-change.type';

/** The order statuses before preparing: a cancel from one gives the day's carcasses back (contract §6.4). */
const BEFORE_PREPARING = ['pending_payment', 'new', 'confirmed'];

/**
 * The request follows its order (contract §3, §6.4), in one transaction under the
 * request's lock. A cancelled order cancels the request (`cancelledBy` from the order's
 * actor; a vendor is the platform's staff, so `admin`) and, cancelled before preparing,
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
  ) {}

  execute(change: OccasionOrderChange): Promise<void> {
    return this.transactions.run(async () => {
      const request = await this.requests.lockForOrder(change.orderId);
      if (request === null) return;
      const now = this.clock.now();
      const moved = followOccasionOrder(
        request,
        change.to === 'cancelled' ? 'cancelled' : 'fulfilled',
        actorOf(change.actorType),
        now,
      );
      if (moved !== null)
        await this.requests.save(moved.request, [moved.event]);
      if (change.to === 'cancelled' && BEFORE_PREPARING.includes(change.from))
        await this.idempotency.runOnce(
          'occasion-release',
          change.orderId,
          async () => {
            await this.bookings.release(
              request.eventDate,
              countOccasionCarcasses(request.lines),
            );
            return { released: true };
          },
        );
    });
  }
}

function actorOf(type: string): OccasionActorType {
  if (type === 'customer') return 'customer';
  if (type === 'system') return 'system';
  return 'admin';
}
