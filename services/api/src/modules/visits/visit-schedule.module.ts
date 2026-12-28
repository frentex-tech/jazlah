import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { MediaModule } from '@modules/media';
import { SettingsModule } from '@modules/settings';
import { AdminVisitSettingsController } from './api/controllers/admin-visit-settings.controller';
import { PublicVisitsController } from './api/controllers/public-visits.controller';
import { VendorVisitSettingsController } from './api/controllers/vendor-visit-settings.controller';
import { DeleteVisitOverrideUseCase } from './application/delete-visit-override.use-case';
import { FindBookableVisitSlotUseCase } from './application/find-bookable-visit-slot.use-case';
import { GetAdminVisitSettingsUseCase } from './application/get-admin-visit-settings.use-case';
import { GetPublicVisitSlotsUseCase } from './application/get-public-visit-slots.use-case';
import { GetVendorVisitCalendarUseCase } from './application/get-vendor-visit-calendar.use-case';
import { GetVendorVisitSettingsUseCase } from './application/get-vendor-visit-settings.use-case';
import { GetVisitOverridesUseCase } from './application/get-visit-overrides.use-case';
import { ListAdminVisitVendorsUseCase } from './application/list-admin-visit-vendors.use-case';
import { ListPublicVisitVendorsUseCase } from './application/list-public-visit-vendors.use-case';
import { SetVisitOverrideUseCase } from './application/set-visit-override.use-case';
import { UpdateAdminVendorVisitsUseCase } from './application/update-admin-vendor-visits.use-case';
import { UpdateAdminVisitSettingsUseCase } from './application/update-admin-visit-settings.use-case';
import { UpdateVendorVisitSettingsUseCase } from './application/update-vendor-visit-settings.use-case';
import { VISIT_SCHEDULE } from './domain/ports/visit-schedule.port';
import { VISIT_SCHEDULE_WRITER } from './domain/ports/visit-schedule-writer.port';
import { VISIT_SEATS } from './domain/ports/visit-seats.port';
import { VISIT_VENDORS } from './domain/ports/visit-vendors.port';
import { PrismaVisitSchedule } from './infrastructure/prisma-visit-schedule';
import { PrismaVisitScheduleWriter } from './infrastructure/prisma-visit-schedule-writer';
import { PrismaVisitSeats } from './infrastructure/prisma-visit-seats';
import { PrismaVisitVendors } from './infrastructure/prisma-visit-vendors';

/**
 * The visit schedule (VIS-API-1 part A, visits.md §3.1–3.6, §5.1, §5.3, §5.4): the
 * admin settings, the vendors' visit fields and overrides, the calendar and the public
 * slots. Exports VISIT_SCHEDULE and FindBookableVisitSlotUseCase for the bookings.
 */
@Module({
  imports: [AuditModule, MediaModule, SettingsModule],
  controllers: [
    AdminVisitSettingsController,
    VendorVisitSettingsController,
    PublicVisitsController,
  ],
  providers: [
    GetAdminVisitSettingsUseCase,
    UpdateAdminVisitSettingsUseCase,
    ListAdminVisitVendorsUseCase,
    UpdateAdminVendorVisitsUseCase,
    GetVendorVisitSettingsUseCase,
    UpdateVendorVisitSettingsUseCase,
    GetVisitOverridesUseCase,
    SetVisitOverrideUseCase,
    DeleteVisitOverrideUseCase,
    GetVendorVisitCalendarUseCase,
    ListPublicVisitVendorsUseCase,
    GetPublicVisitSlotsUseCase,
    FindBookableVisitSlotUseCase,
    { provide: VISIT_SCHEDULE, useClass: PrismaVisitSchedule },
    { provide: VISIT_SCHEDULE_WRITER, useClass: PrismaVisitScheduleWriter },
    { provide: VISIT_SEATS, useClass: PrismaVisitSeats },
    { provide: VISIT_VENDORS, useClass: PrismaVisitVendors },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [VISIT_SCHEDULE, FindBookableVisitSlotUseCase],
})
export class VisitScheduleModule {}
