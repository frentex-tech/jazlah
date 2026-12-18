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

function failed(from: unknown, to: unknown): string[] {
  return validateSync(new Range(from, to)).flatMap((error) =>
    Object.keys(error.constraints ?? {}),
  );
}

describe('MaxDayRange', () => {
  it('accepts one day, and exactly the maximum after from', () => {
    expect(failed('2026-12-01', '2026-12-01')).toEqual([]);
    expect(failed('2026-12-01', '2027-01-01')).toEqual([]);
  });

  it('refuses one day more than the maximum with maxRange', () => {
    expect(failed('2026-12-01', '2027-01-02')).toEqual(['maxRange']);
  });

  it('refuses a last day before the first with minRange', () => {
    expect(failed('2026-12-02', '2026-12-01')).toEqual(['minRange']);
  });

  it('counts across a leap day', () => {
    expect(failed('2028-02-01', '2028-03-03')).toEqual([]);
    expect(failed('2028-02-01', '2028-03-04')).toEqual(['maxRange']);
  });

  it('leaves values that are not calendar dates to the other checks', () => {
    expect(failed('2026-02-30', '2026-12-01')).toEqual([]);
    expect(failed('2026-12-01', 42)).toEqual([]);
    expect(failed(undefined, '2026-12-01')).toEqual([]);
  });
});
