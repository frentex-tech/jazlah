import { isLive } from './is-live';

describe('isLive', () => {
  const now = new Date('2026-12-20T06:00:00.000Z');
  const open = { isActive: true, startsAt: null, endsAt: null };

  it('shows an active one with no dates', () => {
    expect(isLive(open, now)).toBe(true);
  });

  it('hides one switched off', () => {
    expect(isLive({ ...open, isActive: false }, now)).toBe(false);
  });

  it('shows from startsAt exactly and hides from endsAt exactly', () => {
    expect(isLive({ ...open, startsAt: now }, now)).toBe(true);
    expect(
      isLive({ ...open, startsAt: new Date(now.getTime() + 1) }, now),
    ).toBe(false);
    expect(isLive({ ...open, endsAt: new Date(now.getTime() + 1) }, now)).toBe(
      true,
    );
    expect(isLive({ ...open, endsAt: now }, now)).toBe(false);
  });
});
