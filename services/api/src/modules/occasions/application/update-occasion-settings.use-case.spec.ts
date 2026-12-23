import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { DEFAULT_OCCASION_SETTINGS } from '../domain/default-occasion-settings.constants';
import { FixedOccasionPlatformProducts } from '../domain/fakes/fixed-occasion-platform-products.fake';
import { InMemoryOccasionSettings } from '../domain/fakes/in-memory-occasion-settings.fake';
import type { OccasionSettings } from '../domain/occasion-settings.type';
import { UpdateOccasionSettingsUseCase } from './update-occasion-settings.use-case';

const NEXT: OccasionSettings = {
  ...DEFAULT_OCCASION_SETTINGS,
  depositPct: 25,
  arrivalWindows: [
    { start: '12:00', end: '14:00' },
    { start: '08:00', end: '12:00' },
  ],
  productIds: ['product-1'],
};

function setup(hasPlatformVendor = true) {
  const settings = new InMemoryOccasionSettings();
  const audit = new InMemoryAuditLog();
  // Only `product-1` is the platform vendor's; none is while there is no platform vendor.
  const platformProducts = new FixedOccasionPlatformProducts(
    new Set(hasPlatformVendor ? ['product-1'] : []),
  );
  const useCase = new UpdateOccasionSettingsUseCase(
    settings,
    platformProducts,
    { run: <T>(work: () => Promise<T>) => work() },
    audit,
  );
  return { settings, audit, useCase };
}

async function fieldsOf(work: Promise<unknown>): Promise<unknown> {
  try {
    await work;
  } catch (error) {
    return error instanceof AppError ? [error.code, error.details] : error;
  }
  return null;
}

it('replaces the rules whole, audited with the old and new values', async () => {
  const { settings, audit, useCase } = setup();
  expect(await useCase.execute('admin-1', NEXT)).toEqual(NEXT);
  expect(settings.settings).toEqual(NEXT);
  expect(audit.rows).toEqual([
    expect.objectContaining({
      actorId: 'admin-1',
      action: 'occasions.settings.updated',
      entity: 'occasion_settings',
      entityId: settings.id,
      metadata: expect.objectContaining({
        'before.depositPct': 30,
        'after.depositPct': 25,
        'before.productIds': '[]',
        'after.productIds': '["product-1"]',
      }) as unknown,
    }),
  ]);
});

it.each([
  [
    'a window ending before it starts',
    { arrivalWindows: [{ start: '10:00', end: '10:00' }] },
    'arrivalWindows',
    'endBeforeStart',
  ],
  [
    'overlapping windows',
    {
      arrivalWindows: [
        { start: '08:00', end: '10:00' },
        { start: '09:30', end: '11:00' },
      ],
    },
    'arrivalWindows',
    'overlap',
  ],
  [
    'another vendor’s product',
    { productIds: ['product-1', 'product-other'] },
    'productIds',
    'platformVendorProduct',
  ],
  [
    'an unknown product',
    { productIds: ['unknown'] },
    'productIds',
    'platformVendorProduct',
  ],
])('refuses %s', async (_name, change, field, constraint) => {
  const { settings, audit, useCase } = setup();
  expect(
    await fieldsOf(useCase.execute('admin-1', { ...NEXT, ...change })),
  ).toEqual([
    ErrorCode.VALIDATION_FAILED,
    [{ field, constraints: [constraint] }],
  ]);
  expect(settings.settings).toEqual(DEFAULT_OCCASION_SETTINGS);
  expect(audit.rows).toEqual([]);
});

it('refuses products while there is no platform vendor, and takes no products without asking', async () => {
  expect(await fieldsOf(setup(false).useCase.execute('admin-1', NEXT))).toEqual(
    [
      ErrorCode.VALIDATION_FAILED,
      [{ field: 'productIds', constraints: ['platformVendorProduct'] }],
    ],
  );
  const none = { ...NEXT, productIds: [] };
  expect(await setup(false).useCase.execute('admin-1', none)).toEqual(none);
});
