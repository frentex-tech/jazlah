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
import { visitOverrideProblem } from '../domain/visit-override-problem';
import type { VisitSlot } from '../domain/visit-slot.type';
import { assertVisitsEnabled } from './assert-visits-enabled';
import { loadVendorVisitOverrides } from './load-vendor-visit-overrides';
import { refuseVisitFields } from './refuse-visit-fields';
import type { VendorVisitOverridesView } from './vendor-visit-overrides-view.type';

/**
 * The vendor sets or replaces a weekday's or a date's override (§3.6, §5.3), audited.
 * Bookings stay as they are (D4); the answer counts the ones a date keeps. VALIDATION_FAILED
 * on `slots` (slot rules) or `date` (`dateRange`: today to today + the horizon); 403
 * VISITS_NOT_ENABLED unless enabled.
 */
@Injectable()
export class SetVisitOverrideUseCase {
  constructor(
    @Inject(VISIT_SCHEDULE) private readonly schedule: VisitSchedule,
    @Inject(VISIT_SCHEDULE_WRITER)
    private readonly writer: Pick<VisitScheduleWriter, 'putOverride'>,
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
    day: Readonly<{ closed: boolean; slots: readonly VisitSlot[] }>,
  ): Promise<VendorVisitOverridesView> {
    await assertVisitsEnabled(this.schedule, vendorId);
    const today = RiyadhCalendar.dateOf(this.clock.now());
    const problem = visitOverrideProblem(day.closed, day.slots);
    if (problem !== null)
      refuseVisitFields([{ field: 'slots', constraints: [problem] }]);
    if (scope.date !== null) {
      const { bookingHorizonDays } = await this.schedule.settings();
      const ahead = RiyadhCalendar.daysBetween(today, scope.date);
      if (ahead < 0 || ahead > bookingHorizonDays)
        refuseVisitFields([{ field: 'date', constraints: ['dateRange'] }]);
    }
    await this.transactions.run(async () => {
      await this.writer.putOverride(vendorId, { ...scope, ...day });
      await this.audit.write({
        actorId,
        action: VISIT_AUDIT_ACTIONS.overrideSet,
        entity: 'vendor',
        entityId: vendorId,
        metadata: {
          weekday: scope.weekday,
          date: scope.date,
          closed: day.closed,
          slots: JSON.stringify(day.slots),
        },
      });
    });
    return loadVendorVisitOverrides(this.schedule, this.seats, vendorId, today);
  }
}
