import { Inject, Injectable } from '@nestjs/common';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toLatinDigits } from '@common/text/to-latin-digits';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { countOverdueOccasionBalances } from '../domain/count-overdue-occasion-balances';
import { parseOccasionNumber } from '../domain/parse-occasion-number';
import {
  OCCASION_CUSTOMERS,
  type OccasionCustomers,
} from '../domain/ports/occasion-customers.port';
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
import type { AdminOccasionListQuery } from './admin-occasion-list-query.type';
import type { AdminOccasionPageView } from './admin-occasion-page-view.type';
import { expireOccasionOnRead } from './expire-occasion-on-read';

/**
 * The admin queue (contract §5.2): without `status`, `needs_quote` first, then the rest,
 * each newest first. `q` matches a request number or the customers whose name or mobile
 * contains it. A row due to expire is expired first (the expiry on read); it keeps its place,
 * since `quoted`, `accepted` and `expired` share a group, or leaves the page when it no
 * longer matches `status` (the page may come out short; its cursor still holds).
 */
@Injectable()
export class ListAdminOccasionsUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'listForAdmin' | 'expireIfDue' | 'findForAdmin' | 'countByStatus'
    >,
    @Inject(OCCASION_CUSTOMERS)
    private readonly customers: OccasionCustomers,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    query: AdminOccasionListQuery,
    pageRequest: PageRequest,
  ): Promise<AdminOccasionPageView> {
    // Nothing to list while no balance is overdue; once one can be, #122 (it throws until then).
    if (
      query.balanceOverdue === true &&
      countOverdueOccasionBalances(await this.requests.countByStatus()) === 0
    )
      return {
        page: { items: [], nextCursor: null },
        customers: new Map(),
        pickupPoint: null,
      };
    const now = this.clock.now();
    const q = query.q?.trim();
    const page = await this.requests.listForAdmin(
      {
        status: query.status,
        eventFrom: query.from,
        eventTo: query.to,
        search:
          q === undefined
            ? undefined
            : {
                number: parseOccasionNumber(toLatinDigits(q)),
                userIds: await this.customers.matching(q),
              },
      },
      pageRequest,
    );
    const sources = {
      requests: this.requests,
      notices: this.notices,
      transactions: this.transactions,
    };
    const items = [];
    for (const read of page.items) {
      const request = await expireOccasionOnRead(sources, read, now);
      // An expired row no longer matches a `status` filter of `quoted` or `accepted`.
      if (query.status === undefined || request.status === query.status)
        items.push(request);
    }
    const [customers, pickupPoint] = await Promise.all([
      this.customers.contactsOf([
        ...new Set(items.map((request) => request.userId)),
      ]),
      items.some((request) => request.fulfilment === 'pickup')
        ? this.pickupPoints.pickupPoint()
        : Promise.resolve(null),
    ]);
    return { page: { ...page, items }, customers, pickupPoint };
  }
}
