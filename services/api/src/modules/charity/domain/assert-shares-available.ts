import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CharitySacrifice } from './charity-sacrifice.type';
import { remainingShares } from './remaining-shares';

/** CHARITY_SHARES_UNAVAILABLE (`details.remainingShares`) unless `shares` are still on sale. */
export function assertSharesAvailable(
  sacrifice: Pick<CharitySacrifice, 'status' | 'totalShares' | 'takenShares'>,
  shares: number,
): void {
  const remaining = remainingShares(sacrifice);
  if (shares > remaining) {
    throw new AppError(ErrorCode.CHARITY_SHARES_UNAVAILABLE, {
      details: { remainingShares: remaining },
    });
  }
}
