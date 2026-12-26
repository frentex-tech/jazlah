import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { allowedApplicationActions } from '../domain/allowed-application-actions';
import {
  FEED_SELLER_APPLICATIONS,
  type FeedSellerApplications,
} from '../domain/ports/feed-seller-applications.port';
import type { SellerApplicationFilter } from '../domain/seller-application-filter.type';
import type { AdminSellerApplicationView } from './admin-seller-application-view.type';

/** The admin seller applications (contract §5.2): without `status`, pending first (oldest first), then the rest newest first. */
@Injectable()
export class ListSellerApplicationsUseCase {
  constructor(
    @Inject(FEED_SELLER_APPLICATIONS)
    private readonly applications: Pick<FeedSellerApplications, 'list'>,
  ) {}

  async execute(
    filter: SellerApplicationFilter,
    page: PageRequest,
  ): Promise<Page<AdminSellerApplicationView>> {
    const found = await this.applications.list(filter, page);
    return {
      ...found,
      items: found.items.map((application) => ({
        application,
        allowedActions: allowedApplicationActions(application.status),
      })),
    };
  }
}
