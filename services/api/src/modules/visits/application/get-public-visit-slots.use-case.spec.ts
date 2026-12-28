import { GetPublicVisitSlotsUseCase } from './get-public-visit-slots.use-case';
import {
  VISIT_TEST_VENDOR,
  visitErrorOf,
  visitScheduleTestKit,
} from './visit-schedule-test-kit.fake';

function setup() {
  const kit = visitScheduleTestKit();
  return {
    ...kit,
    slots: new GetPublicVisitSlotsUseCase(kit.schedule, kit.seats, kit.clock),
  };
}

const ALL = { from: null, to: null };

it('lists 14 days from today with seats left, hiding slots within the lead time', async () => {
  const { slots, seats, clock } = setup();
  // 08:30 Riyadh: the 09:00 slot starts within the 60-minute lead.
  clock.set(new Date('2027-01-07T05:30:00.000Z'));
  seats.loadRows = [
    {
      vendorId: VISIT_TEST_VENDOR,
      date: '2027-01-07',
      startMinute: 960,
      visitorsBooked: 25,
    },
  ];
  const view = await slots.execute(VISIT_TEST_VENDOR, ALL);
  expect(view.maxVisitorsPerBooking).toBe(10);
  expect(view.days).toHaveLength(14);
  expect(view.days[0]).toEqual({
    date: '2027-01-07',
    closed: false,
    slots: [
      {
        slot: { startMinute: 960, endMinute: 1140, capacity: 20 },
        remaining: 0,
      },
    ],
  });
  expect(view.days[1]?.slots).toHaveLength(1);
});

it('shows a closed date override as closed, and a weekday override instead of the default', async () => {
  const { slots, schedule } = setup();
  await schedule.putOverride(VISIT_TEST_VENDOR, {
    weekday: null,
    date: '2027-01-09',
    closed: true,
    slots: [],
  });
  const evening = { startMinute: 1020, endMinute: 1080, capacity: 5 };
  await schedule.putOverride(VISIT_TEST_VENDOR, {
    weekday: 'sun',
    date: null,
    closed: false,
    slots: [evening],
  });
  const view = await slots.execute(VISIT_TEST_VENDOR, {
    from: '2027-01-09',
    to: '2027-01-10',
  });
  expect(view.days).toEqual([
    { date: '2027-01-09', closed: true, slots: [] },
    {
      date: '2027-01-10',
      closed: false,
      slots: [{ slot: evening, remaining: 5 }],
    },
  ]);
});

it('leaves out days before today and past the horizon', async () => {
  const { slots } = setup();
  const view = await slots.execute(VISIT_TEST_VENDOR, {
    from: '2027-01-05',
    to: '2027-01-08',
  });
  expect(view.days.map((day) => day.date)).toEqual([
    '2027-01-07',
    '2027-01-08',
  ]);
  const far = await slots.execute(VISIT_TEST_VENDOR, {
    from: '2027-02-05',
    to: '2027-02-10',
  });
  expect(far.days.map((day) => day.date)).toEqual(['2027-02-05', '2027-02-06']);
});

it('refuses more than 31 days or an end before the start on `to`', async () => {
  const { slots } = setup();
  expect(
    await visitErrorOf(
      slots.execute(VISIT_TEST_VENDOR, {
        from: '2027-01-07',
        to: '2027-02-07',
      }),
    ),
  ).toEqual([
    'VALIDATION_FAILED',
    [{ field: 'to', constraints: ['maxRange'] }],
  ]);
  expect(
    await visitErrorOf(
      slots.execute(VISIT_TEST_VENDOR, {
        from: '2027-01-07',
        to: '2027-01-06',
      }),
    ),
  ).toEqual([
    'VALIDATION_FAILED',
    [{ field: 'to', constraints: ['minRange'] }],
  ]);
});

it.each([
  ['unknown', null],
  ['suspended', { active: false }],
  ['not enabled', { visitsEnabled: false }],
  ['without a farm', { farm: null }],
])('answers NOT_FOUND for a vendor %s', async (_label, change) => {
  const { slots, schedule } = setup();
  const id = change === null ? 'nobody' : VISIT_TEST_VENDOR;
  if (change !== null)
    schedule.addVendor({ vendorId: VISIT_TEST_VENDOR, ...change });
  expect(await visitErrorOf(slots.execute(id, ALL))).toEqual([
    'NOT_FOUND',
    undefined,
  ]);
});
