import { Inject, Injectable } from '@nestjs/common';
import {
  FEED_SELLER_APPLICATIONS,
  type FeedSellerApplications,
} from '../domain/ports/feed-seller-applications.port';
import type { SellerApplicationStatus } from '../domain/seller-application-status.type';

/** The admin seller application tab counts and nav badge, per status, whatever the filters (contract §5.2). */
@Injectable()
export class CountSellerApplicationsUseCase {
  constructor(
    @Inject(FEED_SELLER_APPLICATIONS)
    private readonly applications: Pick<FeedSellerApplications, 'counts'>,
  ) {}

  execute(): Promise<Record<SellerApplicationStatus, number>> {
    return this.applications.counts();
  }
}
