import { GetVendorVisitSettingsUseCase } from './get-vendor-visit-settings.use-case';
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
  };
}

it('reads the settings even while visits are off for the vendor', async () => {
  expect(await setup(false).get.execute(VISIT_TEST_VENDOR)).toMatchObject({
    visitsEnabled: false,
  });
  expect(await visitErrorOf(setup().get.execute('nobody'))).toEqual([
    'NOT_FOUND',
    undefined,
  ]);
});
