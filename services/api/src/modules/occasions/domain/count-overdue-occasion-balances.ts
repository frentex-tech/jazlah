import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { OccasionStatusCounts } from './occasion-status-counts.type';

/**
 * How many balances are overdue: only a `deposit_paid` request has an unpaid balance, so
 * none while there is none. Once one exists it is INTERNAL_ERROR: balances are #122's,
 * which replaces this function with `occasionPaymentState`.
 */
export function countOverdueOccasionBalances(
  counts: Pick<OccasionStatusCounts, 'deposit_paid'>,
): number {
  if (counts.deposit_paid === 0) return 0;
  throw new AppError(ErrorCode.INTERNAL_ERROR, {
    cause: new Error(
      'Occasion balances are not built yet (#122): a request is deposit_paid',
    ),
  });
}
