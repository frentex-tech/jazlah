import { DeleteVisitOverrideUseCase } from './delete-visit-override.use-case';
import { GetVisitOverridesUseCase } from './get-visit-overrides.use-case';
import { SetVisitOverrideUseCase } from './set-visit-override.use-case';
import {
  VISIT_TEST_VENDOR,
  visitErrorOf,
  visitScheduleTestKit,
} from './visit-schedule-test-kit.fake';

function setup() {
  const kit = visitScheduleTestKit();
  return {
    ...kit,
    get: new GetVisitOverridesUseCase(kit.schedule, kit.seats, kit.clock),
    set: new SetVisitOverrideUseCase(
      kit.schedule,
      kit.schedule,
      kit.seats,
      kit.transactions,
      kit.audit,
      kit.clock,
    ),
    remove: new DeleteVisitOverrideUseCase(
      kit.schedule,
      kit.schedule,
      kit.seats,
      kit.transactions,
      kit.audit,
      kit.clock,
    ),
  };
}

it('deletes an override, so the day goes back to the default', async () => {
  const { set, remove } = setup();
  await set.execute(
    'user-1',
    VISIT_TEST_VENDOR,
    { weekday: 'sat', date: null },
    { closed: true, slots: [] },
  );
  const view = await remove.execute('user-1', VISIT_TEST_VENDOR, {
    weekday: 'sat',
    date: null,
  });
  expect(view.weekdays).toEqual([]);
});

it('refuses VISITS_NOT_ENABLED', async () => {
  const { schedule, remove } = setup();
  schedule.addVendor({ vendorId: VISIT_TEST_VENDOR, visitsEnabled: false });
  expect(
    await visitErrorOf(
      remove.execute('user-1', VISIT_TEST_VENDOR, {
        weekday: 'sat',
        date: null,
      }),
    ),
  ).toEqual(['VISITS_NOT_ENABLED', undefined]);
});
