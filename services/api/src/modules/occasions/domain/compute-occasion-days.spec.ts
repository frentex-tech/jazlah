import { checkOccasionDay } from './check-occasion-day';
import { computeOccasionDays } from './compute-occasion-days';
import type { OccasionDayRules } from './occasion-day-rules.type';

const HORIZON = [
  '2027-01-08',
  '2027-01-09',
  '2027-01-10',
  '2027-01-11',
  '2027-01-12',
  '2027-01-13',
];

const rules = (changes: Partial<OccasionDayRules> = {}): OccasionDayRules => ({
  horizon: HORIZON,
  minuteOfDay: 600,
  leadDays: 3,
  cutoffMinute: 720,
  closedDays: [],
  fulfilment: 'delivery',
  carcassesPerDay: 20,
  booked: new Map(),
  ...changes,
});

describe('computeOccasionDays', () => {
  it('starts lead days after today, up to the end of the horizon', () => {
    const { earliestDate, days } = computeOccasionDays(rules());
    expect(earliestDate).toBe('2027-01-11');
    expect(days.map((d) => d.date)).toEqual([
      '2027-01-11',
      '2027-01-12',
      '2027-01-13',
    ]);
  });

  it('counts the cut-off minute itself as before it, the next one as after', () => {
    expect(computeOccasionDays(rules({ minuteOfDay: 720 })).earliestDate).toBe(
      '2027-01-11',
    );
    expect(computeOccasionDays(rules({ minuteOfDay: 721 })).earliestDate).toBe(
      '2027-01-12',
    );
    expect(
      computeOccasionDays(rules({ minuteOfDay: 1439, cutoffMinute: null }))
        .earliestDate,
    ).toBe('2027-01-11');
  });

  it('marks closed days by scope, full days, and what remains', () => {
    const { days } = computeOccasionDays(
      rules({
        closedDays: [
          { date: '2027-01-13', scope: 'both' },
          { date: '2027-01-11', scope: 'pickup' },
        ],
        booked: new Map([
          ['2027-01-12', 20],
          ['2027-01-11', 6],
        ]),
      }),
    );
    expect(days).toEqual([
      { date: '2027-01-11', status: 'available', remaining: 14 },
      { date: '2027-01-12', status: 'full', remaining: 0 },
      { date: '2027-01-13', status: 'closed', remaining: 0 },
    ]);
  });

  it('has no days when the earliest falls past the horizon', () => {
    expect(computeOccasionDays(rules({ leadDays: 6 }))).toEqual({
      earliestDate: null,
      days: [],
    });
  });
});

describe('checkOccasionDay', () => {
  const closed = rules({
    closedDays: [{ date: '2027-01-12', scope: 'delivery' }],
    booked: new Map([['2027-01-13', 18]]),
  });

  it.each([
    ['2027-01-07', 1, 'PAST_CUTOFF'],
    ['2027-01-10', 1, 'PAST_CUTOFF'],
    ['2027-01-14', 1, 'OUTSIDE_HORIZON'],
    ['2027-01-12', 1, 'CLOSED'],
    ['2027-01-13', 3, 'FULL'],
    ['2027-01-13', 2, null],
    ['2027-01-11', 20, null],
  ])('%s for %i carcasses: %s', (date, carcasses, problem) => {
    expect(checkOccasionDay(closed, date, carcasses)).toBe(problem);
  });

  it('opens a delivery-closed day to pickup', () => {
    expect(
      checkOccasionDay({ ...closed, fulfilment: 'pickup' }, '2027-01-12', 1),
    ).toBeNull();
  });
});
