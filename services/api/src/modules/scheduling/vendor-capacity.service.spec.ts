import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { DbContext } from '@infra/database/db-context';
import type { OperationsSettingsService } from '@modules/settings';
import type { CapacityService } from './capacity.service';
import { VendorCapacityService } from './vendor-capacity.service';

const VENDOR = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';
const ADMIN = '1b2c3d4e-0000-4000-8000-000000000001';
// 00:30 on 2026-11-30 in Riyadh, still 2026-11-29 in UTC.
const NOW = new Date('2026-11-29T21:30:00Z');

/**
 * The rules that refuse before anything is written. What is saved and read is proved
 * against the database in `test/capacity.e2e-spec.ts`.
 */
describe('VendorCapacityService', () => {
  let audit: InMemoryAuditLog;
  let dayRows: unknown[];

  function service(knownVendor: boolean): VendorCapacityService {
    const db = {
      client: { $queryRaw: () => Promise.resolve(dayRows) },
    } as unknown as DbContext;
    return new VendorCapacityService(
      db,
      { run: (work) => work() },
      audit as unknown as AuditLogWriter,
      {} as CapacityService,
      {} as OperationsSettingsService,
      {
        storeOf: (id: string) =>
          Promise.resolve(
            knownVendor
              ? {
                  id,
                  name: { ar: 'متجر', en: 'Store' },
                  city: null,
                  location: null,
                  contactPhone: null,
                  logoUrl: null,
                }
              : null,
          ),
      },
      new FixedClock(NOW),
    );
  }

  const failureOf = (promise: Promise<unknown>) =>
    promise.then(
      () => 'resolved',
      (error: unknown) => (error instanceof AppError ? error : 'other'),
    );

  beforeEach(() => {
    audit = new InMemoryAuditLog();
    dayRows = [];
  });

  it.each([
    ['capacityOf', (s: VendorCapacityService) => s.capacityOf(VENDOR)],
    [
      'setDailyLimits',
      (s: VendorCapacityService) =>
        s.setDailyLimits(
          VENDOR,
          { ordersPerDay: 5, carcassesPerDay: null },
          ADMIN,
        ),
    ],
    [
      'setDayLimits',
      (s: VendorCapacityService) =>
        s.setDayLimits(
          VENDOR,
          '2026-12-01',
          { ordersLimit: 5, carcassesLimit: null },
          ADMIN,
        ),
    ],
    [
      'clearDayLimits',
      (s: VendorCapacityService) =>
        s.clearDayLimits(VENDOR, '2026-12-01', ADMIN),
    ],
  ])('%s answers NOT_FOUND for an unknown vendor', async (_name, call) => {
    const error = await failureOf(call(service(false)));

    expect(error).toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(audit.rows).toEqual([]);
  });

  it('refuses a day before today in Riyadh with notPast on date', async () => {
    const error = await failureOf(
      service(true).setDayLimits(
        VENDOR,
        '2026-11-29',
        { ordersLimit: 5, carcassesLimit: null },
        ADMIN,
      ),
    );

    expect(error).toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'date', constraints: ['notPast'] }],
    });
    expect(audit.rows).toEqual([]);
  });

  it('takes today in Riyadh as not past (just after midnight)', async () => {
    // An unknown vendor stops it after the date check, before any write.
    const error = await failureOf(
      service(false).setDayLimits(
        VENDOR,
        '2026-11-30',
        { ordersLimit: 5, carcassesLimit: null },
        ADMIN,
      ),
    );

    expect(error).toMatchObject({ code: ErrorCode.NOT_FOUND });
  });

  it.each([
    ['without a row', []],
    [
      'whose row has no own limits',
      [{ ordersLimit: null, carcassesLimit: null }],
    ],
  ])(
    'answers NOT_FOUND clearing a day %s, and audits nothing',
    async (_name, rows) => {
      dayRows = rows;

      const error = await failureOf(
        service(true).clearDayLimits(VENDOR, '2026-12-01', ADMIN),
      );

      expect(error).toMatchObject({ code: ErrorCode.NOT_FOUND });
      expect(audit.rows).toEqual([]);
    },
  );
});
