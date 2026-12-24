import type { ReleaseCancelledAdhaOrdersUseCase } from '@modules/orders';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { DbContext } from '@infra/database/db-context';
import type {
  InvalidatePublicCatalogUseCase,
  ListVendorPickerItemsUseCase,
  ReadCatalogNamesUseCase,
} from '@modules/catalog';
import type { AdhaSlotBookingsService } from '@modules/scheduling';
import type { StaffMembersService } from '@modules/staff';
import type { AdhaSeasonRow } from './adha-season-row.type';
import {
  CUT_A,
  CUT_B,
  seasonInput,
  seasonRow,
} from './adha-season-test-data.fake';
import { AdhaSeasonService } from './adha-season.service';

const ADMIN = { userId: '1b2c3d4e-0000-4000-8000-000000000001', ip: null };

/**
 * The service's decisions over a season row kept in memory: activate and deactivate,
 * their repeat, and the refusals before anything is written. Saving against the database
 * is proved in `test/adha-season.e2e-spec.ts`.
 */
describe('AdhaSeasonService', () => {
  let stored: AdhaSeasonRow | null;
  let audit: InMemoryAuditLog;
  let invalidations: number;
  let writes: number;
  let events: string[];

  function service(): AdhaSeasonService {
    const db = {
      client: {
        $queryRaw: () => Promise.resolve([]),
        $executeRaw: () => Promise.resolve(0),
        adhaDay: {
          deleteMany: () => Promise.resolve({ count: 0 }),
          upsert: () => Promise.resolve({ id: 'day' }),
        },
        adhaSlot: {
          create: () => Promise.resolve({}),
          update: () => Promise.resolve({}),
          delete: () => Promise.resolve({}),
        },
        adhaSeason: {
          findFirst: () => Promise.resolve(stored),
          create: () => {
            writes += 1;
            stored = seasonRow();
            return Promise.resolve({ id: stored.id });
          },
          update: ({
            data,
          }: {
            data: { isActive: boolean; updatedById: string };
          }) => {
            writes += 1;
            if (stored !== null) stored = { ...stored, ...data };
            return Promise.resolve(stored);
          },
        },
      },
    } as unknown as DbContext;
    return new AdhaSeasonService(
      db,
      {
        run: async (work) => {
          const result = await work();
          events.push('commit');
          return result;
        },
      },
      audit as unknown as AuditLogWriter,
      {
        bookedOf: () => Promise.resolve(new Map()),
        removeEmpty: () => Promise.resolve(),
      } as unknown as AdhaSlotBookingsService,
      {
        execute: () => Promise.resolve(0),
      } as unknown as ReleaseCancelledAdhaOrdersUseCase,
      {
        execute: () =>
          Promise.resolve(
            [CUT_A, CUT_B].map((id) => ({
              id,
              name: { ar: 'قطع', en: 'Cut' },
            })),
          ),
      } as unknown as ListVendorPickerItemsUseCase,
      {
        execute: () => Promise.resolve([]),
      } as unknown as ReadCatalogNamesUseCase,
      {
        execute: () => {
          invalidations += 1;
          events.push('invalidate');
          return Promise.resolve();
        },
      } as unknown as InvalidatePublicCatalogUseCase,
      {
        namesOf: (ids: string[]) =>
          Promise.resolve(new Map(ids.map((id) => [id, 'سارة']))),
      } as unknown as StaffMembersService,
      new FixedClock(new Date('2027-04-01T09:00:00.000Z')),
    );
  }

  const codeOf = (promise: Promise<unknown>) =>
    promise.then(
      () => null,
      (error: unknown) => (error instanceof AppError ? error.code : 'other'),
    );

  beforeEach(() => {
    stored = seasonRow();
    audit = new InMemoryAuditLog();
    invalidations = 0;
    writes = 0;
    events = [];
  });

  it('answers NOT_FOUND before the first save, to the admin, the public and both actions', async () => {
    stored = null;
    const season = service();
    expect(await codeOf(season.admin())).toBe(ErrorCode.NOT_FOUND);
    expect(await codeOf(season.public())).toBe(ErrorCode.NOT_FOUND);
    expect(await codeOf(season.activate(ADMIN))).toBe(ErrorCode.NOT_FOUND);
    expect(await codeOf(season.deactivate(ADMIN))).toBe(ErrorCode.NOT_FOUND);
  });

  it('hides an inactive season from the public', async () => {
    expect(await codeOf(service().public())).toBe(ErrorCode.NOT_FOUND);
  });

  it('activates once: audited and the catalog forgotten, a repeat writes nothing', async () => {
    const season = service();
    const first = await season.activate(ADMIN);
    expect(first).toMatchObject({ isActive: true, phase: 'closed' });
    expect(first.updatedBy).toEqual({ id: ADMIN.userId, name: 'سارة' });
    expect(await season.activate(ADMIN)).toEqual(first);
    expect(writes).toBe(1);
    expect(invalidations).toBe(1);
    expect(audit.rows).toMatchObject([
      {
        action: 'adha.season.activated',
        entityId: first.id,
        before: { isActive: 'false' },
        after: { isActive: 'true' },
      },
    ]);
  });

  it('deactivates once, a repeat writes nothing', async () => {
    stored = seasonRow({ isActive: true });
    const season = service();
    const first = await season.deactivate(ADMIN);
    expect(first).toMatchObject({ isActive: false, phase: 'closed' });
    expect(await season.deactivate(ADMIN)).toEqual(first);
    expect(writes).toBe(1);
    expect(invalidations).toBe(1);
    expect(audit.rows.map((row) => row.action)).toEqual([
      'adha.season.deactivated',
    ]);
  });

  it('refuses to activate a season without days, and writes nothing', async () => {
    stored = seasonRow({ days: [] });
    expect(await codeOf(service().activate(ADMIN))).toBe(
      ErrorCode.ADHA_SEASON_NO_DAYS,
    );
    expect([writes, invalidations, audit.rows.length]).toEqual([0, 0, 0]);
  });

  it('saves, audits, and forgets the public catalog only after the commit', async () => {
    stored = null;
    const answer = await service().replace(seasonInput(), ADMIN);
    expect(answer.id).toBe(seasonRow().id);
    expect(writes).toBe(1);
    expect(events).toEqual(['commit', 'invalidate']);
    expect(audit.rows).toMatchObject([
      { action: 'adha.season.updated', before: null },
    ]);
  });

  it('refuses a save with an invalid rule before writing (VALIDATION_FAILED)', async () => {
    const error = await service()
      .replace(seasonInput({ lastBookingDate: '2027-05-17' }), ADMIN)
      .catch((caught: unknown) => caught);
    expect(error).toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: expect.arrayContaining([
        { field: 'lastBookingDate', constraints: ['afterLastDay'] },
      ]) as unknown,
    });
    expect([writes, invalidations, audit.rows.length]).toEqual([0, 0, 0]);
    expect(events).toEqual([]);
  });

  it('refuses emptying an active season (ADHA_SEASON_EMPTIED)', async () => {
    stored = seasonRow({ isActive: true });
    expect(
      await codeOf(service().replace(seasonInput({ days: [] }), ADMIN)),
    ).toBe(ErrorCode.ADHA_SEASON_EMPTIED);
    expect([writes, invalidations, audit.rows.length]).toEqual([0, 0, 0]);
  });
});
