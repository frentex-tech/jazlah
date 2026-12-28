import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import {
  VISIT_SCHEDULE_WRITER,
  type VisitScheduleWriter,
} from '../domain/ports/visit-schedule-writer.port';
import type { VendorVisitChanges } from '../domain/vendor-visit-changes.type';
import type { VendorVisitConfig } from '../domain/vendor-visit-config.type';
import { VISIT_AUDIT_ACTIONS } from '../domain/visit-audit-actions.constants';
import { visitFarmProblem } from '../domain/visit-farm-problem';
import { refuseVisitFields } from './refuse-visit-fields';

/**
 * An admin switches a vendor's visits and may set its fee, credit and farm (§5.4; the
 * platform store has no vendor to do it), audited with before and after. NOT_FOUND for
 * an unknown vendor; VALIDATION_FAILED on `farm.instructions` with neither language. Bookings stay (D4).
 */
@Injectable()
export class UpdateAdminVendorVisitsUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'vendor'>,
    @Inject(VISIT_SCHEDULE_WRITER)
    private readonly writer: Pick<VisitScheduleWriter, 'updateVendor'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(
    actorId: string,
    vendorId: string,
    changes: VendorVisitChanges,
  ): Promise<VendorVisitConfig> {
    const problem = visitFarmProblem(changes.farm);
    if (problem !== null)
      refuseVisitFields([
        { field: 'farm.instructions', constraints: [problem] },
      ]);
    return this.transactions.run(async () => {
      const before = await this.schedule.vendor(vendorId);
      if (
        before === null ||
        !(await this.writer.updateVendor(vendorId, changes))
      )
        throw new AppError(ErrorCode.NOT_FOUND);
      const after = await this.schedule.vendor(vendorId);
      if (after === null) throw new AppError(ErrorCode.NOT_FOUND);
      await this.audit.write({
        actorId,
        action: VISIT_AUDIT_ACTIONS.vendorUpdated,
        entity: 'vendor',
        entityId: vendorId,
        before: snapshot(before),
        after: snapshot(after),
      });
      return after;
    });
  }
}

function snapshot(config: VendorVisitConfig): AuditSnapshot {
  return {
    visitsEnabled: String(config.visitsEnabled),
    visitFeeHalalas: String(config.visitFeeHalalas),
    feeCreditAvailable: String(config.feeCreditAvailable),
    farm: config.farm === null ? null : JSON.stringify(config.farm),
  };
}
