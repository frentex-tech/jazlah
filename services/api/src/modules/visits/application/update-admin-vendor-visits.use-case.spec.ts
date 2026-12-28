import { UpdateAdminVendorVisitsUseCase } from './update-admin-vendor-visits.use-case';
import {
  VISIT_TEST_VENDOR,
  visitErrorOf,
  visitScheduleTestKit,
} from './visit-schedule-test-kit.fake';

function setup() {
  const kit = visitScheduleTestKit();
  kit.schedule.addVendor({
    vendorId: VISIT_TEST_VENDOR,
    visitsEnabled: false,
    farm: null,
  });
  return {
    ...kit,
    update: new UpdateAdminVendorVisitsUseCase(
      kit.schedule,
      kit.schedule,
      kit.transactions,
      kit.audit,
    ),
  };
}

const INSTRUCTIONS = { ar: 'البوابة الشرقية', en: 'East gate' };

describe('UpdateAdminVendorVisitsUseCase', () => {
  it('switches visits on and sets the farm, audited before and after', async () => {
    const { update, audit } = setup();
    const saved = await update.execute('admin-1', VISIT_TEST_VENDOR, {
      visitsEnabled: true,
      farm: {
        latitude: 24.7,
        longitude: 46.6,
        address: null,
        instructions: INSTRUCTIONS,
      },
    });
    expect(saved).toMatchObject({
      visitsEnabled: true,
      visitFeeHalalas: 0,
      farm: { latitude: 24.7, instructions: INSTRUCTIONS },
    });
    expect(audit.rows).toEqual([
      expect.objectContaining({
        action: 'visits.vendor.updated',
        entityId: VISIT_TEST_VENDOR,
        before: expect.objectContaining({
          visitsEnabled: 'false',
          farm: null,
        }) as unknown,
        after: expect.objectContaining({ visitsEnabled: 'true' }) as unknown,
      }),
    ]);
  });

  it('keeps the instructions when a farm write leaves them out', async () => {
    const { update } = setup();
    const farm = { latitude: 24.7, longitude: 46.6, address: null };
    await update.execute('admin-1', VISIT_TEST_VENDOR, {
      visitsEnabled: true,
      farm: { ...farm, instructions: INSTRUCTIONS },
    });
    const saved = await update.execute('admin-1', VISIT_TEST_VENDOR, {
      visitsEnabled: true,
      farm: { ...farm, latitude: 25 },
    });
    expect(saved.farm).toEqual({
      ...farm,
      latitude: 25,
      instructions: INSTRUCTIONS,
    });
  });

  it('answers NOT_FOUND for an unknown vendor', async () => {
    const { update, audit } = setup();
    expect(
      await visitErrorOf(
        update.execute('admin-1', 'nobody', { visitsEnabled: true }),
      ),
    ).toEqual(['NOT_FOUND', undefined]);
    expect(audit.rows).toEqual([]);
  });
});

it('refuses instructions with neither language on `farm.instructions`', async () => {
  const { update, audit } = setup();
  expect(
    await visitErrorOf(
      update.execute('admin-1', VISIT_TEST_VENDOR, {
        visitsEnabled: true,
        farm: {
          latitude: 24.7,
          longitude: 46.6,
          address: null,
          instructions: { ar: null, en: null },
        },
      }),
    ),
  ).toEqual([
    'VALIDATION_FAILED',
    [{ field: 'farm.instructions', constraints: ['atLeastOneLanguage'] }],
  ]);
  expect(audit.rows).toEqual([]);
});
