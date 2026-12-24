import { Global, Module } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { AdminSettingsController } from './controllers/admin.controller';
import { PublicSettingsController } from './controllers/public.controller';
import { FeatureFlagsService } from './feature-flags.service';
import { OperationsSettingsService } from './operations-settings.service';
import { FeatureGuard } from '@common/features/feature.guard';

/**
 * The operations settings (SCH-API-1): delivery window, cut-offs, closed days, capacity
 * defaults, minimum order, fees, cash on delivery, the pause and the feature flags. Exports
 * `OperationsSettingsService` for the cart, scheduling and checkout, and
 * `FeatureFlagsService` with `@RequireFeature` for flagged modules. Global for
 * FEATURE_FLAG_READER only (catalog and vendors read `ratings` through it).
 */
@Global()
@Module({
  imports: [AuditModule],
  controllers: [AdminSettingsController, PublicSettingsController],
  providers: [
    OperationsSettingsService,
    FeatureFlagsService,
    FeatureGuard,
    { provide: CLOCK, useClass: SystemClock },
    { provide: FEATURE_FLAG_READER, useExisting: FeatureFlagsService },
  ],
  exports: [
    OperationsSettingsService,
    FeatureFlagsService,
    FeatureGuard,
    FEATURE_FLAG_READER,
  ],
})
export class SettingsModule {}
