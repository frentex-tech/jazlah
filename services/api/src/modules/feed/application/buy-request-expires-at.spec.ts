import { assertNeededBy } from './assert-needed-by';
import { buyRequestExpiresAt } from './buy-request-expires-at';

/** 12:00 Riyadh on 2026-12-26. */
const CREATED = new Date('2026-12-26T09:00:00.000Z');

describe('buyRequestExpiresAt (feed.md §2.3)', () => {
  it('ends at 23:59:59 Riyadh of neededBy when that comes first', () => {
    expect(buyRequestExpiresAt(CREATED, '2027-01-05', 14)).toEqual(
      new Date('2027-01-05T20:59:59.000Z'),
    );
  });

  it('ends buyRequestDays after createdAt when that comes first', () => {
    expect(buyRequestExpiresAt(CREATED, '2027-02-20', 14)).toEqual(
      new Date('2027-01-09T09:00:00.000Z'),
    );
  });

  it('ends buyRequestDays after createdAt without neededBy', () => {
    expect(buyRequestExpiresAt(CREATED, null, 1)).toEqual(
      new Date('2026-12-27T09:00:00.000Z'),
    );
  });

  it('for today ends tonight at Riyadh midnight less a second', () => {
    expect(buyRequestExpiresAt(CREATED, '2026-12-26', 14)).toEqual(
      new Date('2026-12-26T20:59:59.000Z'),
    );
  });
});

describe('assertNeededBy (today to today + 60, Riyadh)', () => {
  // 00:30 Riyadh on 2026-12-27, still the 26th in UTC.
  const now = new Date('2026-12-26T21:30:00.000Z');

  it.each(['2026-12-27', '2027-02-25'])('accepts %s', (day) => {
    expect(() => assertNeededBy(day, now)).not.toThrow();
  });

  it.each(['2026-12-26', '2027-02-26'])('refuses %s', (day) => {
    expect(() => assertNeededBy(day, now)).toThrow(
      expect.objectContaining({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'neededBy', constraints: ['withinHorizon'] }],
      }) as Error,
    );
  });
});
