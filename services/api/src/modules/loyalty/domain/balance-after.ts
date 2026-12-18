import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

/** The balance after moving `points`; POINTS_INSUFFICIENT if it would go below zero. */
export function balanceAfter(balance: number, points: number): number {
  const after = balance + points;
  if (after < 0)
    throw new AppError(ErrorCode.POINTS_INSUFFICIENT, {
      details: { balancePoints: balance },
    });
  return after;
}
