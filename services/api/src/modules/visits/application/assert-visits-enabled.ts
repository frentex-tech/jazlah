import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { VisitSchedule } from '../domain/ports/visit-schedule.port';
import type { VendorVisitConfig } from '../domain/vendor-visit-config.type';

/** The vendor's visit config, or 403 VISITS_NOT_ENABLED unless the admin turned visits on (§5.3). */
export async function assertVisitsEnabled(
  schedule: Pick<VisitSchedule, 'vendor'>,
  vendorId: string,
): Promise<VendorVisitConfig> {
  const config = await schedule.vendor(vendorId);
  if (config === null || !config.visitsEnabled)
    throw new AppError(ErrorCode.VISITS_NOT_ENABLED);
  return config;
}
