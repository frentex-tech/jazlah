import { resolveVisitDay } from './resolve-visit-day';
import type { VisitWeekSlots } from './visit-week-slots.type';

const morning = { startMinute: 540, endMinute: 720, capacity: 20 };
const evening = { startMinute: 960, endMinute: 1140, capacity: 20 };
const defaults: VisitWeekSlots = {
  sun: [morning, evening],
  mon: [morning],
  tue: [morning],
  wed: [morning],
  thu: [morning],
  fri: [],
  sat: [evening],
};
// 2027-01-07 and 2027-01-14 are Thursdays, 2027-01-08 a Friday.
describe('resolveVisitDay', () => {
  it('uses the admin default, and a default weekday with no slots is closed', () => {
    expect(resolveVisitDay('2027-01-07', 'thu', defaults, [])).toEqual({
      source: 'default',
      closed: false,
      slots: [morning],
    });
    expect(resolveVisitDay('2027-01-08', 'fri', defaults, [])).toEqual({
      source: 'default',
      closed: true,
      slots: [],
    });
  });

  it('prefers a date override to a weekday override to the default', () => {
    const weekday = {
      weekday: 'thu',
      date: null,
      closed: false,
      slots: [evening],
    } as const;
    const date = {
      weekday: null,
      date: '2027-01-07',
      closed: true,
      slots: [],
    } as const;
    expect(resolveVisitDay('2027-01-07', 'thu', defaults, [weekday])).toEqual({
      source: 'weekday',
      closed: false,
      slots: [evening],
    });
    expect(
      resolveVisitDay('2027-01-07', 'thu', defaults, [weekday, date]),
    ).toEqual({
      source: 'date',
      closed: true,
      slots: [],
    });
    expect(
      resolveVisitDay('2027-01-14', 'thu', defaults, [weekday, date]).source,
    ).toBe('weekday');
  });
});
