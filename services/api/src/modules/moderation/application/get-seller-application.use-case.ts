import { Inject, Injectable } from '@nestjs/common';
import {
  FEED_SELLER_APPLICATIONS,
  type FeedSellerApplications,
} from '../domain/ports/feed-seller-applications.port';
import type { AdminSellerApplicationView } from './admin-seller-application-view.type';
import { loadSellerApplicationView } from './load-seller-application-view';

/** A seller application's admin detail (contract §5.2); NOT_FOUND for none. */
@Injectable()
export class GetSellerApplicationUseCase {
  constructor(
    @Inject(FEED_SELLER_APPLICATIONS)
    private readonly applications: Pick<FeedSellerApplications, 'find'>,
  ) {}

  execute(id: string): Promise<AdminSellerApplicationView> {
    return loadSellerApplicationView(this.applications, id);
  }
}
