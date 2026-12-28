import { GetVendorVisitSettingsUseCase } from './get-vendor-visit-settings.use-case';
import { UpdateVendorVisitSettingsUseCase } from './update-vendor-visit-settings.use-case';
import {
  VISIT_TEST_VENDOR,
  visitErrorOf,
  visitScheduleTestKit,
} from './visit-schedule-test-kit.fake';

function setup(visitsEnabled = true) {
  const kit = visitScheduleTestKit();
  kit.schedule.addVendor({ vendorId: VISIT_TEST_VENDOR, visitsEnabled });
  return {
    get: new GetVendorVisitSettingsUseCase(kit.schedule),
    update: new UpdateVendorVisitSettingsUseCase(kit.schedule, kit.schedule),
  };
}

const NEXT = { visitFeeHalalas: 5000, feeCreditAvailable: true, farm: null };

it('replaces the fee, credit and farm, answering the next GET', async () => {
  const { get, update } = setup();
  const saved = await update.execute(VISIT_TEST_VENDOR, NEXT);
  expect(saved).toMatchObject(NEXT);
  expect(saved).toEqual(await get.execute(VISIT_TEST_VENDOR));
});

it('refuses VISITS_NOT_ENABLED while the admin keeps visits off', async () => {
  const { get, update } = setup(false);
  expect(await visitErrorOf(update.execute(VISIT_TEST_VENDOR, NEXT))).toEqual([
    'VISITS_NOT_ENABLED',
    undefined,
  ]);
  expect((await get.execute(VISIT_TEST_VENDOR)).visitFeeHalalas).toBe(0);
});

it('keeps one-language instructions and refuses none on `farm.instructions`', async () => {
  const { update } = setup();
  const farm = { latitude: 24.7, longitude: 46.6, address: null };
  const saved = await update.execute(VISIT_TEST_VENDOR, {
    ...NEXT,
    farm: { ...farm, instructions: { ar: 'البوابة الشرقية', en: null } },
  });
  expect(saved.farm?.instructions).toEqual({ ar: 'البوابة الشرقية', en: null });
  expect(
    await visitErrorOf(
      update.execute(VISIT_TEST_VENDOR, {
        ...NEXT,
        farm: { ...farm, instructions: { ar: null, en: null } },
      }),
    ),
  ).toEqual([
    'VALIDATION_FAILED',
    [{ field: 'farm.instructions', constraints: ['atLeastOneLanguage'] }],
  ]);
});
