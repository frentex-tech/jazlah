import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import type { VisitBookingView } from './visit-booking-view.type';
import { VisitBookingViews } from './visit-booking-views';

/** The customer's bookings (visits.md §5.2): `upcoming` soonest first, `past` newest first. */
@Injectable()
export class ListMyVisitBookingsUseCase {
  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<VisitBookingRepository, 'listOfCustomer'>,
    @Inject(VisitBookingViews)
    private readonly views: Pick<VisitBookingViews, 'load'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    when: 'upcoming' | 'past',
    page: PageRequest,
  ): Promise<Page<VisitBookingView>> {
    const found = await this.bookings.listOfCustomer(
      userId,
      when,
      RiyadhCalendar.dateOf(this.clock.now()),
      page,
    );
    return {
      items: await this.views.load(found.items),
      nextCursor: found.nextCursor,
    };
  }
}
