import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import {
  VISIT_SCHEDULE_WRITER,
  type VisitScheduleWriter,
} from '../domain/ports/visit-schedule-writer.port';
import type { VendorVisitConfig } from '../domain/vendor-visit-config.type';
import type { VisitFarmChange } from '../domain/visit-farm-change.type';
import { visitFarmProblem } from '../domain/visit-farm-problem';
import { assertVisitsEnabled } from './assert-visits-enabled';
import { refuseVisitFields } from './refuse-visit-fields';

/**
 * The vendor replaces its fee, credit and farm (§5.3; `visitsEnabled` is the admin's);
 * a null farm takes it off the public list; instructions left out stay. 403 VISITS_NOT_ENABLED unless enabled.
 */
@Injectable()
export class UpdateVendorVisitSettingsUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'vendor'>,
    @Inject(VISIT_SCHEDULE_WRITER)
    private readonly writer: Pick<VisitScheduleWriter, 'updateVendor'>,
  ) {}

  async execute(
    vendorId: string,
    next: Readonly<{
      visitFeeHalalas: number;
      feeCreditAvailable: boolean;
      farm: VisitFarmChange | null;
    }>,
  ): Promise<VendorVisitConfig> {
    await assertVisitsEnabled(this.schedule, vendorId);
    const problem = visitFarmProblem(next.farm);
    if (problem !== null)
      refuseVisitFields([
        { field: 'farm.instructions', constraints: [problem] },
      ]);
    await this.writer.updateVendor(vendorId, next);
    const saved = await this.schedule.vendor(vendorId);
    if (saved === null) throw new AppError(ErrorCode.NOT_FOUND);
    return saved;
  }
}
