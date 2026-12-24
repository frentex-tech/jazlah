import { adhaFillOf } from './adha-fill-of';

describe('adhaFillOf', () => {
  it('floors the percent', () => {
    expect(adhaFillOf(2, 3)).toEqual({
      booked: 2,
      capacity: 3,
      percent: 66,
      status: 'available',
    });
  });

  it('is available up to 79 percent and almost full from 80', () => {
    expect(adhaFillOf(79, 100).status).toBe('available');
    expect(adhaFillOf(80, 100).status).toBe('almost_full');
    expect(adhaFillOf(99, 100).status).toBe('almost_full');
  });

  it('is full at capacity, and above it with the percent not capped', () => {
    expect(adhaFillOf(60, 60)).toMatchObject({ percent: 100, status: 'full' });
    expect(adhaFillOf(75, 50)).toMatchObject({ percent: 150, status: 'full' });
  });

  it('reads a zero capacity as 0 percent, or 100 with bookings, both full', () => {
    expect(adhaFillOf(0, 0)).toMatchObject({ percent: 0, status: 'full' });
    expect(adhaFillOf(3, 0)).toMatchObject({ percent: 100, status: 'full' });
  });
});
