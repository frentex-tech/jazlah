import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { countOverdueOccasionBalances } from './count-overdue-occasion-balances';

describe('countOverdueOccasionBalances', () => {
  it('is 0 while no request is deposit_paid', () => {
    expect(countOverdueOccasionBalances({ deposit_paid: 0 })).toBe(0);
  });

  it('refuses once a request is deposit_paid: balances are #122', () => {
    let thrown: unknown = null;
    try {
      countOverdueOccasionBalances({ deposit_paid: 1 });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(AppError);
    expect(thrown).toMatchObject({ code: ErrorCode.INTERNAL_ERROR });
  });
});
