import { Global, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { ADHA_BOOKING, CatalogModule } from '@modules/catalog';
import { ADHA_CALENDAR, SchedulingModule } from '@modules/scheduling';
import { ORDER_ADHA_SLOTS, OrdersModule } from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { StaffModule } from '@modules/staff';
import { VendorsModule } from '@modules/vendors';
import { AdhaAvailabilityService } from './adha-availability.service';
import { AdhaBoardService } from './adha-board.service';
import { AdhaOrderSlotsService } from './adha-order-slots.service';
import { AdhaBookingCalendarService } from './adha-booking-calendar.service';
import { AdhaSeasonService } from './adha-season.service';
import { AdminAdhaController } from './controllers/admin.controller';
import { PublicAdhaController } from './controllers/public.controller';

/**
 * The Eid al-Adha season (ADH-API-1 #131, FR-ADH-01 to 04), behind the `adha` flag: one
 * season row with its days and slots, edited and switched on by admins (area
 * `settings`), read publicly. What each vendor books in a slot is scheduling's. Global
 * only to bind ports of modules it imports, without a circular import (as KitchensModule):
 * the catalog's ADHA_BOOKING and scheduling's ADHA_CALENDAR (AdhaBookingCalendarService),
 * and the orders module's ORDER_ADHA_SLOTS (AdhaOrderSlotsService: an order's slot and
 * cancel deadline). The daily board and slaughter list (`AdhaBoardService`, area `orders`)
 * read orders through the orders module's exports; the vendor day picker
 * (`AdhaAvailabilityService`) takes slots and cut-offs from scheduling.
 */
@Global()
@Module({
  imports: [
    AuditModule,
    CatalogModule,
    OrdersModule,
    SchedulingModule,
    SettingsModule,
    StaffModule,
    VendorsModule,
  ],
  controllers: [AdminAdhaController, PublicAdhaController],
  providers: [
    AdhaSeasonService,
    AdhaBookingCalendarService,
    { provide: ADHA_BOOKING, useExisting: AdhaBookingCalendarService },
    { provide: ADHA_CALENDAR, useExisting: AdhaBookingCalendarService },
    AdhaAvailabilityService,
    AdhaBoardService,
    AdhaOrderSlotsService,
    { provide: ORDER_ADHA_SLOTS, useExisting: AdhaOrderSlotsService },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [ADHA_BOOKING, ADHA_CALENDAR, ORDER_ADHA_SLOTS],
})
export class AdhaModule {}
