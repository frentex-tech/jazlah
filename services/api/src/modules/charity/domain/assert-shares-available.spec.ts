import { ErrorCode } from '@common/errors/error-code.enum';
import { assertSharesAvailable } from './assert-shares-available';
import { remainingShares } from './remaining-shares';

function thrown(work: () => void): unknown {
  try {
    work();
  } catch (error) {
    return error;
  }
  return undefined;
}

const open = { status: 'open' as const, totalShares: 7, takenShares: 5 };

describe('remainingShares and assertSharesAvailable', () => {
  it('leaves the shares neither paid nor held', () => {
    expect(remainingShares(open)).toBe(2);
    expect(() => assertSharesAvailable(open, 2)).not.toThrow();
  });

  it('refuses more than remain, saying how many do', () => {
    expect(thrown(() => assertSharesAvailable(open, 3))).toMatchObject({
      code: ErrorCode.CHARITY_SHARES_UNAVAILABLE,
      details: { remainingShares: 2 },
    });
  });

  it('sells nothing from a sacrifice that is not open', () => {
    const full = { ...open, status: 'full' as const, takenShares: 7 };
    expect(remainingShares(full)).toBe(0);
    expect(thrown(() => assertSharesAvailable(full, 1))).toMatchObject({
      details: { remainingShares: 0 },
    });
  });
});
