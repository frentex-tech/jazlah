import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Money } from '@common/money/money';

/**
 * A wallet part beside another method is less than what is left to pay (`due`): the
 * whole amount from the wallet is the `wallet` method. Otherwise VALIDATION_FAILED on
 * `walletAmountHalalas` (`lessThanTotal`).
 */
export function assertWalletPartFits(part: Money, due: Money): void {
  if (!part.isLessThan(due)) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, {
      details: [
        { field: 'walletAmountHalalas', constraints: ['lessThanTotal'] },
      ],
    });
  }
}
