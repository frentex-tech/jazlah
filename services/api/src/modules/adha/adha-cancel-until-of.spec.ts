import { adhaCancelUntilOf } from './adha-cancel-until-of';

describe('adhaCancelUntilOf', () => {
  it('is the slot start in Riyadh less the hours: 07:00 on 16 May, 48 hours, is 14 May 04:00 UTC', () => {
    expect(adhaCancelUntilOf('2027-05-16', 420, 48)).toEqual(
      new Date('2027-05-14T04:00:00.000Z'),
    );
  });

  it('is the slot start itself with 0 hours', () => {
    expect(adhaCancelUntilOf('2027-05-16', 780, 0)).toEqual(
      new Date('2027-05-16T10:00:00.000Z'),
    );
  });

  it('crosses Riyadh midnight: 01:00 less 2 hours is 23:00 the day before', () => {
    expect(adhaCancelUntilOf('2027-05-16', 60, 2)).toEqual(
      new Date('2027-05-15T20:00:00.000Z'),
    );
  });

  it('reaches back the full 168 hours', () => {
    expect(adhaCancelUntilOf('2027-05-16', 0, 168)).toEqual(
      new Date('2027-05-08T21:00:00.000Z'),
    );
  });
});
