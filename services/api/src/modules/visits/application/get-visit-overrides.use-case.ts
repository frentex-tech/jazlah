import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import { VISIT_SEATS, type VisitSeats } from '../domain/ports/visit-seats.port';
import { assertVisitsEnabled } from './assert-visits-enabled';
import { loadVendorVisitOverrides } from './load-vendor-visit-overrides';
import type { VendorVisitOverridesView } from './vendor-visit-overrides-view.type';

/** The vendor's weekday and date overrides and the admin template (§3.6). 403 VISITS_NOT_ENABLED unless enabled. */
@Injectable()
export class GetVisitOverridesUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE) private readonly schedule: VisitSchedule,
    @Inject(VISIT_SEATS)
    private readonly seats: Pick<VisitSeats, 'activeBookings'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(vendorId: string): Promise<VendorVisitOverridesView> {
    await assertVisitsEnabled(this.schedule, vendorId);
    return loadVendorVisitOverrides(
      this.schedule,
      this.seats,
      vendorId,
      RiyadhCalendar.dateOf(this.clock.now()),
    );
  }
}
