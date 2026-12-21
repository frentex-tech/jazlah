import { validateSync } from 'class-validator';
import { MaxDayRange } from './max-day-range.decorator';

class Range {
  constructor(
    readonly from: unknown,
    to: unknown,
  ) {
    this.to = to;
  }

  @MaxDayRange('from', 31)
  readonly to: unknown;
}

class OpenRange {
  constructor(
    readonly from: unknown,
    to: unknown,
  ) {
    this.to = to;
  }

  @MaxDayRange('from')
  readonly to: unknown;
}

function failed(from: unknown, to: unknown, range = Range): string[] {
  return validateSync(new range(from, to)).flatMap((error) =>
    Object.keys(error.constraints ?? {}),
  );
}

describe('MaxDayRange', () => {
  it('accepts one day, and exactly the maximum, both days included', () => {
    expect(failed('2026-12-01', '2026-12-01')).toEqual([]);
    expect(failed('2026-12-01', '2026-12-31')).toEqual([]);
  });

  it('refuses one day more than the maximum with maxRange (QA M-14: 32 days)', () => {
    expect(failed('2026-12-01', '2027-01-01')).toEqual(['maxRange']);
  });

  it('refuses a last day before the first with minRange', () => {
    expect(failed('2026-12-02', '2026-12-01')).toEqual(['minRange']);
  });

  it('without a maximum, accepts any span and still refuses a last day before the first', () => {
    expect(failed('2026-01-01', '2036-12-31', OpenRange)).toEqual([]);
    expect(failed('2026-12-01', '2026-12-01', OpenRange)).toEqual([]);
    expect(failed('2026-12-02', '2026-12-01', OpenRange)).toEqual(['minRange']);
  });

  it('counts across a leap day', () => {
    expect(failed('2028-02-01', '2028-03-02')).toEqual([]);
    expect(failed('2028-02-01', '2028-03-03')).toEqual(['maxRange']);
  });

  it('leaves values that are not calendar dates to the other checks', () => {
    expect(failed('2026-02-30', '2026-12-01')).toEqual([]);
    expect(failed('2026-12-01', 42)).toEqual([]);
    expect(failed(undefined, '2026-12-01')).toEqual([]);
  });
});
