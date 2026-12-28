import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import type { VisitBookingListFilter } from '../domain/visit-booking-list-filter.type';
import type { VisitBookingView } from './visit-booking-view.type';
import { VisitBookingViews } from './visit-booking-views';

/**
 * The vendor's and the admin's booking lists (visits.md §5.3, §5.4), `startsAt`
 * ascending: the vendor passes its own id and `bookedOnly`, the admin any filter.
 */
@Injectable()
export class ListVisitBookingsUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<VisitBookingRepository, 'list'>,
    @Inject(VisitBookingViews)
    private readonly views: Pick<VisitBookingViews, 'load'>,
  ) {}

  async execute(
    filter: VisitBookingListFilter,
    page: PageRequest,
  ): Promise<Page<VisitBookingView>> {
    const found = await this.bookings.list(filter, page);
    return {
      items: await this.views.load(found.items),
      nextCursor: found.nextCursor,
    };
  }
}
