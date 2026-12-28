import { DeleteVisitOverrideUseCase } from './delete-visit-override.use-case';
import { GetVisitOverridesUseCase } from './get-visit-overrides.use-case';
import { SetVisitOverrideUseCase } from './set-visit-override.use-case';
import {
  VISIT_TEST_VENDOR,
  visitErrorOf,
  visitScheduleTestKit,
} from './visit-schedule-test-kit.fake';

const SLOT = { startMinute: 480, endMinute: 660, capacity: 30 };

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

it('sets weekday and date overrides, audited, answering the next GET', async () => {
  const { set, get, audit, seats } = setup();
  seats.bookingRows = [
    {
      vendorId: VISIT_TEST_VENDOR,
      date: '2027-01-14',
      startMinute: 540,
      active: 2,
      reachedBooked: 2,
    },
    {
      vendorId: VISIT_TEST_VENDOR,
      date: '2027-01-14',
      startMinute: 480,
      active: 1,
      reachedBooked: 1,
    },
  ];
  await set.execute(
    'user-1',
    VISIT_TEST_VENDOR,
    { weekday: 'sat', date: null },
    { closed: false, slots: [SLOT] },
  );
  await set.execute(
    'user-1',
    VISIT_TEST_VENDOR,
    { weekday: 'fri', date: null },
    { closed: true, slots: [] },
  );
  const view = await set.execute(
    'user-1',
    VISIT_TEST_VENDOR,
    { weekday: null, date: '2027-01-14' },
    { closed: false, slots: [SLOT] },
  );
  expect(view).toEqual(await get.execute(VISIT_TEST_VENDOR));
  expect(view.weekdays.map((day) => day.weekday)).toEqual(['fri', 'sat']);
  // The 09:00 bookings are kept: 09:00 is not a slot of that day any more (D4).
  expect(view.dates).toEqual([
    { date: '2027-01-14', closed: false, slots: [SLOT], keptBookings: 2 },
  ]);
  expect(audit.rows).toHaveLength(3);
  expect(audit.rows[2]).toMatchObject({
    action: 'visits.override.set',
    entityId: VISIT_TEST_VENDOR,
    metadata: { weekday: null, date: '2027-01-14', closed: false },
  });
});

it.each([
  ['closed with slots', { closed: true, slots: [SLOT] }, 'closedWithSlots'],
  ['open without slots', { closed: false, slots: [] }, 'openWithoutSlots'],
  [
    'off the 15-minute steps',
    { closed: false, slots: [{ ...SLOT, endMinute: 661 }] },
    'quarterHour',
  ],
])('refuses a day %s on `slots`', async (_label, day, constraint) => {
  const { set } = setup();
  expect(
    await visitErrorOf(
      set.execute(
        'user-1',
        VISIT_TEST_VENDOR,
        { weekday: 'sat', date: null },
        day,
      ),
    ),
  ).toEqual([
    'VALIDATION_FAILED',
    [{ field: 'slots', constraints: [constraint] }],
  ]);
});

it.each(['2027-01-06', '2027-02-07'])(
  'refuses the date %s outside today to the horizon',
  async (date) => {
    const { set } = setup();
    expect(
      await visitErrorOf(
        set.execute(
          'user-1',
          VISIT_TEST_VENDOR,
          { weekday: null, date },
          { closed: true, slots: [] },
        ),
      ),
    ).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'date', constraints: ['dateRange'] }],
    ]);
  },
);

it('refuses VISITS_NOT_ENABLED on every override route', async () => {
  const { schedule, get, set, remove } = setup();
  schedule.addVendor({ vendorId: VISIT_TEST_VENDOR, visitsEnabled: false });
  const scope = { weekday: 'sat', date: null } as const;
  for (const work of [
    get.execute(VISIT_TEST_VENDOR),
    set.execute('user-1', VISIT_TEST_VENDOR, scope, {
      closed: true,
      slots: [],
    }),
    remove.execute('user-1', VISIT_TEST_VENDOR, scope),
  ])
    expect(await visitErrorOf(work)).toEqual(['VISITS_NOT_ENABLED', undefined]);
});

it('refuses VISITS_NOT_ENABLED', async () => {
  const { schedule, set } = setup();
  schedule.addVendor({ vendorId: VISIT_TEST_VENDOR, visitsEnabled: false });
  expect(
    await visitErrorOf(
      set.execute(
        'user-1',
        VISIT_TEST_VENDOR,
        { weekday: 'sat', date: null },
        { closed: true, slots: [] },
      ),
    ),
  ).toEqual(['VISITS_NOT_ENABLED', undefined]);
});
