import { Money } from '@common/money/money';
import { DEFAULT_OCCASION_SETTINGS } from './default-occasion-settings.constants';
import { reviewReasonFor } from './review-reason-for';

const judge = (carcasses: number, estimate: number, notes: string | null) =>
  reviewReasonFor(
    { carcasses, estimate: Money.of(estimate), notes },
    DEFAULT_OCCASION_SETTINGS,
  );

describe('reviewReasonFor', () => {
  it('quotes automatically at the thresholds', () => {
    expect(judge(5, 1_000_000, null)).toBeNull();
    expect(judge(5, 1_000_000, '   ')).toBeNull();
  });

  it('reports the first rule that holds, in order', () => {
    expect(judge(6, 2_000_000, 'x')).toBe('carcasses');
    expect(judge(5, 1_000_001, 'x')).toBe('amount');
    expect(judge(1, 1, 'نبيها مشوية')).toBe('notes');
  });
});
