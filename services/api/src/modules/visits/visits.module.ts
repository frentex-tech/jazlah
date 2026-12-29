import { Module } from '@nestjs/common';
import { VisitBookingsModule } from './visit-bookings.module';
import { VisitScheduleModule } from './visit-schedule.module';

/**
 * Farm visits (VIS-API-1, contract `docs/contracts/v11-part5/visits.md`), behind the
 * `visits` flag: the schedule (admin settings, vendor settings and slot overrides, the
 * calendar and public slots) and the bookings (fee payment, cancel and refunds, check-in
 * and no-show, realtime, reminders and jobs). The schedule is imported first so its
 * `admin/visits/settings` and `admin/visits/vendors` routes are registered before the
 * bookings' `admin/visits/:id`.
 */
@Module({
  imports: [VisitScheduleModule, VisitBookingsModule],
  exports: [VisitScheduleModule, VisitBookingsModule],
})
export class VisitsModule {}
