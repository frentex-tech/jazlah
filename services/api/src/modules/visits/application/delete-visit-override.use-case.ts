import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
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
import { VISIT_SEATS, type VisitSeats } from '../domain/ports/visit-seats.port';
import { VISIT_AUDIT_ACTIONS } from '../domain/visit-audit-actions.constants';
import type { VisitOverrideScope } from '../domain/visit-override-scope.type';
import { assertVisitsEnabled } from './assert-visits-enabled';
import { loadVendorVisitOverrides } from './load-vendor-visit-overrides';
import type { VendorVisitOverridesView } from './vendor-visit-overrides-view.type';

/**
 * The vendor removes a weekday's or a date's override, so the day goes back to the
 * level below (D3), audited; bookings stay (D4). Removing none is a no-op. 403
 * VISITS_NOT_ENABLED unless enabled.
 */
@Injectable()
export class DeleteVisitOverrideUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE) private readonly schedule: VisitSchedule,
    @Inject(VISIT_SCHEDULE_WRITER)
    private readonly writer: Pick<VisitScheduleWriter, 'deleteOverride'>,
    @Inject(VISIT_SEATS)
    private readonly seats: Pick<VisitSeats, 'activeBookings'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    actorId: string,
    vendorId: string,
    scope: VisitOverrideScope,
  ): Promise<VendorVisitOverridesView> {
    await assertVisitsEnabled(this.schedule, vendorId);
    await this.transactions.run(async () => {
      await this.writer.deleteOverride(vendorId, scope);
      await this.audit.write({
        actorId,
        action: VISIT_AUDIT_ACTIONS.overrideDeleted,
        entity: 'vendor',
        entityId: vendorId,
        metadata: { weekday: scope.weekday, date: scope.date },
      });
    });
    return loadVendorVisitOverrides(
      this.schedule,
      this.seats,
      vendorId,
      RiyadhCalendar.dateOf(this.clock.now()),
    );
  }
}
