import { countKeptVisitBookings } from './count-kept-visit-bookings';

it('counts the active bookings of the day whose start is no longer a slot', () => {
  const bookings = [
    { date: '2027-01-14', startMinute: 540, active: 2, reachedBooked: 2 },
    { date: '2027-01-14', startMinute: 960, active: 1, reachedBooked: 0 },
    { date: '2027-01-15', startMinute: 600, active: 4, reachedBooked: 4 },
  ];
  expect(countKeptVisitBookings('2027-01-14', [], bookings)).toBe(3);
  expect(
    countKeptVisitBookings(
      '2027-01-14',
      [{ startMinute: 960, endMinute: 1080, capacity: 5 }],
      bookings,
    ),
  ).toBe(2);
  expect(countKeptVisitBookings('2027-01-16', [], bookings)).toBe(0);
});
