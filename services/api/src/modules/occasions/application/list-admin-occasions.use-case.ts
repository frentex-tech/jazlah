import { Inject, Injectable } from '@nestjs/common';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toLatinDigits } from '@common/text/to-latin-digits';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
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
 * since `quoted`, `accepted` and `expired` share a group.
 */
@Injectable()
export class ListAdminOccasionsUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'listForAdmin' | 'expireIfDue' | 'findForAdmin'
    >,
    @Inject(OCCASION_CUSTOMERS)
    private readonly customers: OccasionCustomers,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    query: AdminOccasionListQuery,
    pageRequest: PageRequest,
  ): Promise<AdminOccasionPageView> {
    // shortcut: no balance is overdue before #122 adds the balance, so the filter matches nothing.
    if (query.balanceOverdue === true)
      return { page: { items: [], nextCursor: null }, customers: new Map() };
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
    for (const request of page.items)
      items.push(await expireOccasionOnRead(sources, request, now));
    const customers = await this.customers.contactsOf([
      ...new Set(items.map((request) => request.userId)),
    ]);
    return { page: { ...page, items }, customers };
  }
}
