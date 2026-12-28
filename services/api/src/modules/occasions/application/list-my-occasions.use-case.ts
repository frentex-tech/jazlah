import { Inject, Injectable } from '@nestjs/common';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  OCCASION_ANIMAL_RELEASE,
  type OccasionAnimalRelease,
} from '../domain/ports/occasion-animal-release.port';
import {
  OCCASION_NOTICES,
  type OccasionNotices,
} from '../domain/ports/occasion-notices.port';
import {
  OCCASION_PICKUP_POINTS,
  type OccasionPickupPoints,
} from '../domain/ports/occasion-pickup-points.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import type { OccasionActionContext } from '../domain/occasion-action-context.type';
import {
  OCCASION_OPERATIONS,
  type OccasionOperationsSource,
} from '../domain/ports/occasion-operations.port';
import {
  OCCASION_ORDERS,
  type OccasionOrders,
} from '../domain/ports/occasion-orders.port';
import { expireOccasionOnRead } from './expire-occasion-on-read';
import { loadOccasionActionContext } from './load-occasion-action-context';
import type { OccasionPageView } from './occasion-page-view.type';

/**
 * The customer's requests, newest first (contract §5.1); each due to expire is expired
 * first (`expireOccasionOnRead`). The pickup point is read only for a page with a pickup
 * row, for its `city`; each row's action context as the detail's
 * (`loadOccasionActionContext`), for its `nextAction`.
 */
@Injectable()
export class ListMyOccasionsUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      | 'listForCustomer'
      | 'expireIfDue'
      | 'expireWithOrderIfDue'
      | 'findForAdmin'
    >,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(OCCASION_ORDERS)
    private readonly orders: Pick<OccasionOrders, 'stateOf'>,
    @Inject(OCCASION_OPERATIONS)
    private readonly operations: OccasionOperationsSource,
    @Inject(OCCASION_ANIMAL_RELEASE)
    private readonly release: OccasionAnimalRelease,
  ) {}

  async execute(userId: string, page: PageRequest): Promise<OccasionPageView> {
    const now = this.clock.now();
    const found = await this.requests.listForCustomer(userId, page);
    const items = [];
    for (const request of found.items) {
      items.push(await expireOccasionOnRead(this.expiry(), request, now));
    }
    const pickupPoint = items.some((request) => request.fulfilment === 'pickup')
      ? await this.pickupPoints.pickupPoint()
      : null;
    const contexts = new Map<string, OccasionActionContext>();
    for (const request of items) {
      const { context } = await loadOccasionActionContext(
        { orders: this.orders, operations: this.operations },
        request,
      );
      contexts.set(request.id, context);
    }
    return {
      page: { items, nextCursor: found.nextCursor },
      pickupPoint,
      contexts,
      now,
    };
  }

  private expiry() {
    return {
      requests: this.requests,
      notices: this.notices,
      release: this.release,
      transactions: this.transactions,
    };
  }
}
