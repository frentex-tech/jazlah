import { GetVisitOverridesUseCase } from './get-visit-overrides.use-case';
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
  };
}

it('lists weekday overrides Sunday first and date overrides from today on, with the template', async () => {
  const { get, schedule, seats } = setup();
  const closed = { closed: true, slots: [] };
  await schedule.putOverride(VISIT_TEST_VENDOR, {
    weekday: 'sat',
    date: null,
    ...closed,
  });
  await schedule.putOverride(VISIT_TEST_VENDOR, {
    weekday: 'mon',
    date: null,
    ...closed,
  });
  await schedule.putOverride(VISIT_TEST_VENDOR, {
    weekday: null,
    date: '2027-01-06',
    ...closed,
  });
  await schedule.putOverride(VISIT_TEST_VENDOR, {
    weekday: null,
    date: '2027-01-14',
    ...closed,
  });
  seats.bookingRows = [
    {
      vendorId: VISIT_TEST_VENDOR,
      date: '2027-01-14',
      startMinute: 540,
      active: 2,
      reachedBooked: 1,
    },
  ];
  const view = await get.execute(VISIT_TEST_VENDOR);
  expect(view.weekdays.map((day) => day.weekday)).toEqual(['mon', 'sat']);
  expect(view.dates).toEqual([
    { date: '2027-01-14', ...closed, keptBookings: 2 },
  ]);
  expect(view.defaults.fri).toHaveLength(1);
});

it('refuses VISITS_NOT_ENABLED', async () => {
  const { get, schedule } = setup();
  schedule.addVendor({ vendorId: VISIT_TEST_VENDOR, visitsEnabled: false });
  expect(await visitErrorOf(get.execute(VISIT_TEST_VENDOR))).toEqual([
    'VISITS_NOT_ENABLED',
    undefined,
  ]);
});
