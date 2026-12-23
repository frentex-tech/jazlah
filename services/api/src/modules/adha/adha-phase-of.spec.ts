import { adhaPhaseOf } from './adha-phase-of';

const season = {
  isActive: true,
  bookingOpensAt: new Date('2027-04-25T21:00:00.000Z'),
  earlyBookingEndsAt: new Date('2027-05-05T20:59:59.000Z') as Date | null,
  lastBookingDate: new Date('2027-05-15T00:00:00.000Z'),
};
const at = (instant: string, changes: Partial<typeof season> = {}) =>
  adhaPhaseOf({ ...season, ...changes }, new Date(instant));

describe('adhaPhaseOf', () => {
  it('is closed while the season is inactive, whatever the time', () => {
    expect(at('2027-05-01T09:00:00.000Z', { isActive: false })).toBe('closed');
  });

  it('is closed before booking opens, early from it until early booking ends', () => {
    expect(at('2027-04-25T20:59:59.999Z')).toBe('closed');
    expect(at('2027-04-25T21:00:00.000Z')).toBe('early');
    expect(at('2027-05-05T20:59:58.999Z')).toBe('early');
  });

  it('is direct from the end of early booking to the end of lastBookingDate in Riyadh', () => {
    expect(at('2027-05-05T20:59:59.000Z')).toBe('direct');
    // 23:59 on 2027-05-15 in Riyadh.
    expect(at('2027-05-15T20:59:59.999Z')).toBe('direct');
    // Midnight starting 2027-05-16 in Riyadh, still the 15th in UTC.
    expect(at('2027-05-15T21:00:00.000Z')).toBe('closed');
  });

  it('goes from closed straight to direct without an early phase', () => {
    expect(at('2027-04-25T21:00:00.000Z', { earlyBookingEndsAt: null })).toBe(
      'direct',
    );
    expect(at('2027-04-25T20:59:00.000Z', { earlyBookingEndsAt: null })).toBe(
      'closed',
    );
  });
});
