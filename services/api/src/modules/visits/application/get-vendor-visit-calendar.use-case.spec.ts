import { GetVendorVisitCalendarUseCase } from './get-vendor-visit-calendar.use-case';
import {
  VISIT_TEST_VENDOR,
  visitErrorOf,
  visitScheduleTestKit,
} from './visit-schedule-test-kit.fake';

function setup() {
  const kit = visitScheduleTestKit();
  return {
    ...kit,
    calendar: new GetVendorVisitCalendarUseCase(kit.schedule, kit.seats),
  };
}

it('shows each day with its source, seats, kept and confirmed bookings', async () => {
  const { calendar, schedule, seats } = setup();
  // Thursday the 7th: a date override with only 16:00, cut to 10 seats.
  await schedule.putOverride(VISIT_TEST_VENDOR, {
    weekday: null,
    date: '2027-01-07',
    closed: false,
    slots: [{ startMinute: 960, endMinute: 1140, capacity: 10 }],
  });
  await schedule.putOverride(VISIT_TEST_VENDOR, {
    weekday: 'fri',
    date: null,
    closed: true,
    slots: [],
  });
  seats.loadRows = [
    {
      vendorId: VISIT_TEST_VENDOR,
      date: '2027-01-07',
      startMinute: 960,
      visitorsBooked: 12,
    },
    {
      vendorId: VISIT_TEST_VENDOR,
      date: '2027-01-07',
      startMinute: 540,
      visitorsBooked: 3,
    },
  ];
  seats.bookingRows = [
    {
      vendorId: VISIT_TEST_VENDOR,
      date: '2027-01-07',
      startMinute: 960,
      active: 4,
      reachedBooked: 3,
    },
    {
      vendorId: VISIT_TEST_VENDOR,
      date: '2027-01-07',
      startMinute: 540,
      active: 1,
      reachedBooked: 1,
    },
  ];
  const days = await calendar.execute(
    VISIT_TEST_VENDOR,
    '2027-01-07',
    '2027-01-09',
  );
  expect(days).toEqual([
    {
      date: '2027-01-07',
      source: 'date',
      closed: false,
      slots: [
        {
          slot: { startMinute: 960, endMinute: 1140, capacity: 10 },
          booked: 12,
          remaining: 0,
        },
      ],
      keptBookings: 1,
      bookings: 4,
    },
    {
      date: '2027-01-08',
      source: 'weekday',
      closed: true,
      slots: [],
      keptBookings: 0,
      bookings: 0,
    },
    expect.objectContaining({
      date: '2027-01-09',
      source: 'default',
      closed: false,
    }),
  ]);
});

it('refuses VISITS_NOT_ENABLED', async () => {
  const { calendar, schedule } = setup();
  schedule.addVendor({ vendorId: VISIT_TEST_VENDOR, visitsEnabled: false });
  expect(
    await visitErrorOf(
      calendar.execute(VISIT_TEST_VENDOR, '2027-01-07', '2027-01-07'),
    ),
  ).toEqual(['VISITS_NOT_ENABLED', undefined]);
});
