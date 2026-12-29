import { Inject, Injectable } from '@nestjs/common';
import type { FieldError } from '@common/errors/field-error.type';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  VISIT_SCHEDULE,
  type VisitSchedule,
} from '../domain/ports/visit-schedule.port';
import {
  VISIT_SCHEDULE_WRITER,
  type VisitScheduleWriter,
} from '../domain/ports/visit-schedule-writer.port';
import { VISIT_AUDIT_ACTIONS } from '../domain/visit-audit-actions.constants';
import type { VisitSettings } from '../domain/visit-settings.type';
import { visitSlotsProblem } from '../domain/visit-slots-problem';
import { VISIT_WEEKDAYS } from '../domain/visit-weekdays.constants';
import { refuseVisitFields } from './refuse-visit-fields';

/**
 * An admin replaces the visit settings whole (§5.4; the ranges are the DTO's), audited
 * with the old and new values. Each weekday's list follows the slot rules (§3.6; empty
 * is closed), or VALIDATION_FAILED on `defaultSlots.<weekday>`. Bookings stay (D4).
 */
@Injectable()
export class UpdateAdminVisitSettingsUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE)
    private readonly schedule: Pick<VisitSchedule, 'settings'>,
    @Inject(VISIT_SCHEDULE_WRITER)
    private readonly writer: Pick<VisitScheduleWriter, 'replaceSettings'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(actorId: string, next: VisitSettings): Promise<VisitSettings> {
    const problems: FieldError[] = VISIT_WEEKDAYS.flatMap((weekday) => {
      const problem = visitSlotsProblem(next.defaultSlots[weekday]);
      return problem === null
        ? []
        : [{ field: `defaultSlots.${weekday}`, constraints: [problem] }];
    });
    if (problems.length > 0) refuseVisitFields(problems);
    await this.transactions.run(async () => {
      const before = await this.schedule.settings();
      const id = await this.writer.replaceSettings(next);
      await this.audit.write({
        actorId,
        action: VISIT_AUDIT_ACTIONS.settingsUpdated,
        entity: 'visit_settings',
        entityId: id,
        metadata: { ...flat('before', before), ...flat('after', next) },
      });
    });
    return this.schedule.settings();
  }
}

/** `{ minLeadMinutes: 60 }` as `{ "before.minLeadMinutes": 60 }`, the slots as JSON text: audit metadata is flat. */
function flat(
  prefix: string,
  settings: VisitSettings,
): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(settings).map(([key, value]: [string, unknown]) => [
      `${prefix}.${key}`,
      typeof value === 'number' ? value : JSON.stringify(value),
    ]),
  );
}
