import { Inject, Injectable } from '@nestjs/common';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  OCCASION_NOTICES,
  type OccasionNotices,
} from '../domain/ports/occasion-notices.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import { expireOccasionOnRead } from './expire-occasion-on-read';
import type { OccasionPageView } from './occasion-page-view.type';

/** The customer's requests, newest first (contract §5.1); each due to expire is expired first (`expireOccasionOnRead`). */
@Injectable()
export class ListMyOccasionsUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'listForCustomer' | 'expireIfDue' | 'findForAdmin'
    >,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string, page: PageRequest): Promise<OccasionPageView> {
    const now = this.clock.now();
    const found = await this.requests.listForCustomer(userId, page);
    const items = [];
    for (const request of found.items) {
      items.push(await expireOccasionOnRead(this.expiry(), request, now));
    }
    return { page: { items, nextCursor: found.nextCursor }, now };
  }

  private expiry() {
    return {
      requests: this.requests,
      notices: this.notices,
      transactions: this.transactions,
    };
  }
}
