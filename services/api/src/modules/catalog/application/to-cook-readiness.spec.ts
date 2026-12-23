import { toCookReadiness } from './to-cook-readiness';

const DAY = {
  earliestDate: '2026-12-24',
  windowStart: '16:00',
  sameDayCutoff: '18:00',
};

describe('toCookReadiness', () => {
  it('is null while no day is open', () => {
    expect(
      toCookReadiness(
        { earliestDate: null, windowStart: null, sameDayCutoff: '18:00' },
        new Date('2026-12-23T10:00:00.000Z'),
      ),
    ).toBeNull();
  });

  it('counts the minutes to the window start in Riyadh (UTC+3)', () => {
    // 2026-12-24 16:00 Riyadh is 13:00 UTC; from 2026-12-23 19:00 UTC: 18 hours.
    expect(toCookReadiness(DAY, new Date('2026-12-23T19:00:00.000Z'))).toEqual({
      date: '2026-12-24',
      readyInMinutes: 1_080,
      sameDayCutoff: '18:00',
    });
  });

  it('reads a day starting just after midnight in Riyadh as that day', () => {
    // 2026-12-23 21:30 UTC is 00:30 Riyadh on the 24th: 15 h 30 min to 16:00.
    expect(
      toCookReadiness(DAY, new Date('2026-12-23T21:30:00.000Z'))
        ?.readyInMinutes,
    ).toBe(930);
  });

  it('rounds part of a minute up and never goes below 0', () => {
    expect(
      toCookReadiness(DAY, new Date('2026-12-24T12:59:30.000Z'))
        ?.readyInMinutes,
    ).toBe(1);
    expect(
      toCookReadiness(DAY, new Date('2026-12-24T14:00:00.000Z'))
        ?.readyInMinutes,
    ).toBe(0);
  });
});
