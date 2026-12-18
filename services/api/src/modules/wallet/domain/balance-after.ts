import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Money } from '@common/money/money';

/**
 * The balance after moving `amount` (signed) from `balance`. A wallet never goes below
 * zero: WALLET_INSUFFICIENT with `details.balanceHalalas`, the balance now.
 */
export function balanceAfter(balance: Money, amount: Money): Money {
  const after = balance.add(amount);
  if (after.halalas < 0) {
    throw new AppError(ErrorCode.WALLET_INSUFFICIENT, {
      details: { balanceHalalas: balance.halalas },
    });
  }
  return after;
}
