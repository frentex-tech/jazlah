import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { CodSettlementCandidate } from './cod-settlement-candidate.type';
/** A batch can reserve only delivered, collected, unreserved shipments of one provider. */
export function codSettlementTotal(
  provider: string,
  candidates: readonly CodSettlementCandidate[],
): Money {
  if (
    candidates.length === 0 ||
    candidates.some(
      (row) =>
        row.provider !== provider ||
        row.status !== 'delivered' ||
        row.collectedHalalas === null ||
        row.collectedHalalas <= 0 ||
        row.reserved,
    )
  )
    throw new AppError(ErrorCode.CONFLICT);
  return Money.sum(
    candidates.map((row) => Money.of(row.collectedHalalas ?? 0)),
  );
}
