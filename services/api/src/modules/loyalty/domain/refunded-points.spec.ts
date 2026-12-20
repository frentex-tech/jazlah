import { refundedPoints } from './refunded-points';

describe('refundedPoints', () => {
  const share = (refundedHalalas: number) => ({
    baseHalalas: 6_400,
    refundedHalalas,
  });

  it('takes back nothing before a refund', () => {
    expect(refundedPoints(64, share(0))).toBe(0);
  });

  it('takes back the share of the items refunded, rounded down', () => {
    expect(refundedPoints(64, share(99))).toBe(0);
    expect(refundedPoints(64, share(100))).toBe(1);
    expect(refundedPoints(64, share(6_399))).toBe(63);
  });

  it('takes back all of it once the items are refunded, the delivery fee beyond them adding nothing', () => {
    expect(refundedPoints(64, share(6_400))).toBe(64);
    expect(refundedPoints(64, share(7_634))).toBe(64);
  });
});
