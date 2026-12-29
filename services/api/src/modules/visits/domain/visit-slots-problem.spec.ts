import { visitOverrideProblem } from './visit-override-problem';
import { visitSlotsProblem } from './visit-slots-problem';

const slot = (startMinute: number, endMinute: number, capacity = 20) => ({
  startMinute,
  endMinute,
  capacity,
});

describe('visitSlotsProblem', () => {
  it('passes ordered quarter-hour slots and an empty list', () => {
    expect(visitSlotsProblem([slot(540, 720), slot(720, 735)])).toBeNull();
    expect(visitSlotsProblem([])).toBeNull();
  });

  it.each([
    [
      'more than 8 slots',
      Array.from({ length: 9 }, (_, i) => slot(i * 60, i * 60 + 30)),
      'maxSlots',
    ],
    ['a time off the 15-minute steps', [slot(540, 610)], 'quarterHour'],
    ['an end before its start', [slot(600, 600)], 'endBeforeStart'],
    ['capacity 0', [slot(540, 600, 0)], 'capacity'],
    ['capacity 501', [slot(540, 600, 501)], 'capacity'],
    ['overlapping slots', [slot(540, 720), slot(705, 810)], 'overlap'],
    ['slots out of time order', [slot(900, 960), slot(540, 600)], 'overlap'],
  ])('refuses %s', (_label, slots, constraint) => {
    expect(visitSlotsProblem(slots)).toBe(constraint);
  });
});

describe('visitOverrideProblem', () => {
  it('needs no slots when closed and some when open', () => {
    expect(visitOverrideProblem(true, [])).toBeNull();
    expect(visitOverrideProblem(true, [slot(540, 600)])).toBe(
      'closedWithSlots',
    );
    expect(visitOverrideProblem(false, [])).toBe('openWithoutSlots');
    expect(visitOverrideProblem(false, [slot(540, 600)])).toBeNull();
    expect(visitOverrideProblem(false, [slot(540, 610)])).toBe('quarterHour');
  });
});
