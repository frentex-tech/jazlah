import { Global, Module } from '@nestjs/common';
import { KITCHEN_DIRECTORY } from '@common/auth/kitchen-directory.constants';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import {
  CatalogModule,
  COOK_SCHEDULE,
  COOKABLE_DISHES,
  DISH_KITCHEN_COUNTS,
} from '@modules/catalog';
import { CoverageModule } from '@modules/coverage';
import { SchedulingModule } from '@modules/scheduling';
import { SettingsModule } from '@modules/settings';
import { UsersModule } from '@modules/users';
import { VendorsModule } from '@modules/vendors';
import { AdminKitchensController } from './controllers/admin.controller';
import { KitchenCatalogService } from './kitchen-catalog.service';
import { KitchenCookScheduleService } from './kitchen-cook-schedule.service';
import { KitchenUsersService } from './kitchen-users.service';
import { KitchensService } from './kitchens.service';

/**
 * The contracted kitchens (KIT-API-1): admins' kitchens and the users of their panel,
 * behind the `kitchens` flag. CRUD-shaped until cooking jobs arrive (#127). Global only to
 * bind ports of modules it imports or that cannot import it, without a circular import:
 * the catalog's COOKABLE_DISHES and DISH_KITCHEN_COUNTS (KitchenCatalogService), COOK_SCHEDULE
 * (KitchenCookScheduleService), and
 * KITCHEN_DIRECTORY, which the auth module's kitchen `me` reads (KitchensService).
 */
@Global()
@Module({
  imports: [
    AuditModule,
    CatalogModule,
    CoverageModule,
    SchedulingModule,
    SettingsModule,
    UsersModule,
    VendorsModule,
  ],
  controllers: [AdminKitchensController],
  providers: [
    KitchensService,
    KitchenUsersService,
    KitchenCatalogService,
    { provide: COOKABLE_DISHES, useExisting: KitchenCatalogService },
    { provide: DISH_KITCHEN_COUNTS, useExisting: KitchenCatalogService },
    KitchenCookScheduleService,
    { provide: COOK_SCHEDULE, useExisting: KitchenCookScheduleService },
    { provide: KITCHEN_DIRECTORY, useExisting: KitchensService },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [
    COOK_SCHEDULE,
    COOKABLE_DISHES,
    DISH_KITCHEN_COUNTS,
    KITCHEN_DIRECTORY,
  ],
})
export class KitchensModule {}
