import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import type { VendorVisitConfig } from '../domain/vendor-visit-config.type';

/** The vendor's own visit settings (§3.5), also while visits are off for it, so the dashboard can say why. */
@Injectable()
export class GetVendorVisitSettingsUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'vendor'>,
  ) {}

  async execute(vendorId: string): Promise<VendorVisitConfig> {
    const config = await this.schedule.vendor(vendorId);
    if (config === null) throw new AppError(ErrorCode.NOT_FOUND);
    return config;
  }
}
