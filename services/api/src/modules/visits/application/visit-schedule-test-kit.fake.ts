import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryVisitSchedule } from '../domain/fakes/in-memory-visit-schedule.fake';
import { InMemoryVisitSeats } from '../domain/fakes/in-memory-visit-seats.fake';

/** Thursday 2027-01-07, 08:00 Riyadh. */
export const VISIT_TEST_NOW = new Date('2027-01-07T05:00:00.000Z');
export const VISIT_TEST_VENDOR = 'vendor-1';

/** The fakes the visit schedule use cases take (unit tests only). */
export function visitScheduleTestKit() {
  const schedule = new InMemoryVisitSchedule();
  schedule.addVendor({ vendorId: VISIT_TEST_VENDOR });
  return {
    schedule,
    seats: new InMemoryVisitSeats(),
    audit: new InMemoryAuditLog(),
    clock: new FixedClock(VISIT_TEST_NOW),
    transactions: { run: <T>(work: () => Promise<T>) => work() },
  };
}

/** The AppError code and details a call throws, or null. */
export async function visitErrorOf(work: Promise<unknown>): Promise<unknown> {
  try {
    await work;
  } catch (error) {
    return error instanceof Error && 'code' in error
      ? [error.code, (error as { details?: unknown }).details]
      : error;
  }
  return null;
}
