import type { Money } from '@common/money/money';
import type { OccasionOperations } from './occasion-operations.type';

/** The balance may be paid in cash (contract §4.3): COD is offered for occasions and the balance is not above its cap. */
export function isCodBalanceAllowed(
  operations: Pick<OccasionOperations, 'codForOccasions' | 'codMax'>,
  balance: Money,
): boolean {
  return (
    operations.codForOccasions &&
    (operations.codMax === null || !balance.isGreaterThan(operations.codMax))
  );
}
