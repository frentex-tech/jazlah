import { Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { CatalogModule } from '@modules/catalog';
import { SchedulingModule } from '@modules/scheduling';
import { SettingsModule } from '@modules/settings';
import { StaffModule } from '@modules/staff';
import { AdhaSeasonService } from './adha-season.service';
import { AdminAdhaController } from './controllers/admin.controller';
import { PublicAdhaController } from './controllers/public.controller';

/**
 * The Eid al-Adha season (ADH-API-1 #131, FR-ADH-01 to 04), behind the `adha` flag: one
 * season row with its days and slots, edited and switched on by admins (area
 * `settings`), read publicly. What each vendor books in a slot is scheduling's.
 */
@Module({
  imports: [
    AuditModule,
    CatalogModule,
    SchedulingModule,
    SettingsModule,
    StaffModule,
  ],
  controllers: [AdminAdhaController, PublicAdhaController],
  providers: [AdhaSeasonService, { provide: CLOCK, useClass: SystemClock }],
})
export class AdhaModule {}
