import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { balanceAfter } from './balance-after';

describe('balanceAfter', () => {
  it('adds and takes', () => {
    expect(balanceAfter(100, 50)).toBe(150);
    expect(balanceAfter(100, -100)).toBe(0);
  });

  it('refuses to go below zero with the balance', () => {
    let error: unknown;
    try {
      balanceAfter(100, -101);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      code: ErrorCode.POINTS_INSUFFICIENT,
      details: { balancePoints: 100 },
    });
  });
});
