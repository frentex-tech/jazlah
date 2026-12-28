import { formatCommissionPercent } from './format-commission-percent';

describe('formatCommissionPercent', () => {
  it.each([
    [1000, '10%'],
    [1250, '12.5%'],
    [1275, '12.75%'],
    [0, '0%'],
    [1, '0.01%'],
    [10000, '100%'],
  ])('%i basis points → %s', (basisPoints, expected) => {
    expect(formatCommissionPercent(basisPoints)).toBe(expected);
  });
});
