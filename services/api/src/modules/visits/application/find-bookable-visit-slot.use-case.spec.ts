import { FindBookableVisitSlotUseCase } from './find-bookable-visit-slot.use-case';
import {
  VISIT_TEST_VENDOR,
  visitErrorOf,
  visitScheduleTestKit,
} from './visit-schedule-test-kit.fake';

function setup() {
  const kit = visitScheduleTestKit();
  return {
    ...kit,
    find: new FindBookableVisitSlotUseCase(kit.schedule, kit.clock),
  };
}

const reasonOf = async (work: Promise<unknown>) => visitErrorOf(work);

it('answers the slot with its instants and what the booking copies', async () => {
  const { find } = setup();
  const found = await find.execute({
    vendorId: VISIT_TEST_VENDOR,
    date: '2027-01-07',
    start: '16:00',
  });
  expect(found).toMatchObject({
    vendor: { vendorId: VISIT_TEST_VENDOR },
    settings: { maxVisitorsPerBooking: 10 },
    slot: { startMinute: 960, endMinute: 1140, capacity: 20 },
    startsAt: new Date('2027-01-07T13:00:00.000Z'),
    endsAt: new Date('2027-01-07T16:00:00.000Z'),
  });
});

it.each([
  ['not_offered', { vendorId: 'nobody', date: '2027-01-08', start: '16:00' }],
  [
    'out_of_range',
    { vendorId: VISIT_TEST_VENDOR, date: '2027-01-06', start: '16:00' },
  ],
  [
    'out_of_range',
    { vendorId: VISIT_TEST_VENDOR, date: '2027-02-07', start: '16:00' },
  ],
  [
    'no_slot',
    { vendorId: VISIT_TEST_VENDOR, date: '2027-01-08', start: '09:00' },
  ],
])('refuses %s', async (reason, query) => {
  const { find } = setup();
  expect(await reasonOf(find.execute(query))).toEqual([
    'VISIT_SLOT_NOT_AVAILABLE',
    { reason },
  ]);
});

it('refuses too_soon within the lead time, and takes a slot exactly at it', async () => {
  const { find, clock } = setup();
  const query = {
    vendorId: VISIT_TEST_VENDOR,
    date: '2027-01-07',
    start: '09:00',
  };
  await expect(find.execute(query)).resolves.toBeDefined();
  clock.set(new Date('2027-01-07T05:01:00.000Z'));
  expect(await reasonOf(find.execute(query))).toEqual([
    'VISIT_SLOT_NOT_AVAILABLE',
    { reason: 'too_soon' },
  ]);
});

it('refuses a closed day and a suspended vendor', async () => {
  const { find, schedule } = setup();
  await schedule.putOverride(VISIT_TEST_VENDOR, {
    weekday: null,
    date: '2027-01-09',
    closed: true,
    slots: [],
  });
  expect(
    await reasonOf(
      find.execute({
        vendorId: VISIT_TEST_VENDOR,
        date: '2027-01-09',
        start: '16:00',
      }),
    ),
  ).toEqual(['VISIT_SLOT_NOT_AVAILABLE', { reason: 'closed' }]);
  schedule.addVendor({ vendorId: VISIT_TEST_VENDOR, active: false });
  expect(
    await reasonOf(
      find.execute({
        vendorId: VISIT_TEST_VENDOR,
        date: '2027-01-08',
        start: '16:00',
      }),
    ),
  ).toEqual(['VISIT_SLOT_NOT_AVAILABLE', { reason: 'not_offered' }]);
});
