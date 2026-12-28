import { DEFAULT_VISIT_SETTINGS } from '../domain/default-visit-settings.constants';
import { GetAdminVisitSettingsUseCase } from './get-admin-visit-settings.use-case';
import { visitScheduleTestKit } from './visit-schedule-test-kit.fake';

function setup() {
  const kit = visitScheduleTestKit();
  return {
    ...kit,
    get: new GetAdminVisitSettingsUseCase(kit.schedule),
  };
}

it('reads the settings', async () => {
  expect(await setup().get.execute()).toEqual(DEFAULT_VISIT_SETTINGS);
});
