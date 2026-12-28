import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { DbContext } from '@infra/database/db-context';
import { FeatureFlagsService } from './feature-flags.service';

const ROW_ID = '1b2c3d4e-0000-4000-8000-0000000000f1';
const ADMIN = '1b2c3d4e-0000-4000-8000-000000000001';

/** Reading, refusing and changing flags over a settings row held in memory. */
describe('FeatureFlagsService', () => {
  let stored: unknown;
  let audit: InMemoryAuditLog;
  let service: FeatureFlagsService;

  beforeEach(() => {
    stored = {};
    audit = new InMemoryAuditLog();
    const db = {
      client: {
        $queryRaw: () => Promise.resolve([]),
        operationsSettings: {
          findFirst: () => Promise.resolve({ id: ROW_ID, features: stored }),
          update: ({ data }: { data: { features: unknown } }) => {
            stored = data.features;
            return Promise.resolve({});
          },
        },
      },
    } as unknown as DbContext;
    service = new FeatureFlagsService(
      db,
      { run: (work) => work() },
      audit as unknown as AuditLogWriter,
    );
  });

  it('starts with every flag off', async () => {
    await expect(service.all()).resolves.toEqual({
      wallet: false,
      complaints: false,
      charity: false,
      loyalty: false,
      campaigns: false,
      staffRoles: false,
      vendorStories: false,
      cancellation: false,
      ratings: false,
      finance: false,
      content: false,
      occasions: false,
      kitchens: false,
      adha: false,
      feed: false,
      chat: false,
      visits: false,
    });
  });

  it('reads only `true` as on, and ignores unknown names', async () => {
    stored = { wallet: true, loyalty: 'yes', retired: true };

    const flags = await service.all();

    expect(flags.wallet).toBe(true);
    expect(flags.loyalty).toBe(false);
    expect(flags).not.toHaveProperty('retired');
  });

  it('refuses a flag that is off with FEATURE_DISABLED naming it', async () => {
    const error = await service
      .assertEnabled('wallet')
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(ErrorCode.FEATURE_DISABLED);
    expect((error as AppError).details).toEqual({ feature: 'wallet' });
  });

  it('lets a flag that is on through', async () => {
    stored = { wallet: true };

    await expect(service.assertEnabled('wallet')).resolves.toBeUndefined();
  });

  it('changes only the flags sent and audits what changed', async () => {
    stored = { charity: true };

    const after = await service.update({ wallet: true, charity: true }, ADMIN);

    expect(after.wallet).toBe(true);
    expect(after.charity).toBe(true);
    expect(after.loyalty).toBe(false);
    expect(stored).toMatchObject({ wallet: true, charity: true });
    expect(audit.rows).toEqual([
      expect.objectContaining({
        actorId: ADMIN,
        action: 'settings.features.updated',
        entityId: ROW_ID,
        before: { wallet: 'false' },
        after: { wallet: 'true' },
      }),
    ]);
  });

  it('writes and audits nothing when no flag changes', async () => {
    await service.update({ wallet: false }, ADMIN);

    expect(stored).toEqual({});
    expect(audit.rows).toEqual([]);
  });
});
