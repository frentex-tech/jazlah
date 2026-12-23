import { adhaDayLabelOf } from './adha-day-label-of';

describe('adhaDayLabelOf', () => {
  it('names Eid day and the three days of Tashreeq by their offset', () => {
    expect(adhaDayLabelOf('2027-05-16', '2027-05-16')).toEqual({
      hijriDay: 10,
      label: { ar: 'يوم العيد', en: 'Eid day' },
    });
    expect(adhaDayLabelOf('2027-05-17', '2027-05-16')).toEqual({
      hijriDay: 11,
      label: { ar: 'أول أيام التشريق', en: '1st day of Tashreeq' },
    });
    expect(adhaDayLabelOf('2027-05-18', '2027-05-16')).toEqual({
      hijriDay: 12,
      label: { ar: 'ثاني أيام التشريق', en: '2nd day of Tashreeq' },
    });
    expect(adhaDayLabelOf('2027-05-19', '2027-05-16')).toEqual({
      hijriDay: 13,
      label: { ar: 'ثالث أيام التشريق', en: '3rd day of Tashreeq' },
    });
  });

  it('counts across a month end', () => {
    expect(adhaDayLabelOf('2026-06-01', '2026-05-30').hijriDay).toBe(12);
  });

  it('throws outside the four days', () => {
    expect(() => adhaDayLabelOf('2027-05-15', '2027-05-16')).toThrow(
      RangeError,
    );
    expect(() => adhaDayLabelOf('2027-05-20', '2027-05-16')).toThrow(
      RangeError,
    );
  });
});
