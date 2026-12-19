import { Money } from '@common/money/money';
import { VAT_IN_GROSS } from '@common/money/vat.constants';

/** A VAT-inclusive amount (zero or more) without its VAT: gross − round-half-up(gross × 15 / 115). */
export function netOfVat(gross: Money): Money {
  return gross.subtract(
    gross.multiplyByFraction(VAT_IN_GROSS.numerator, VAT_IN_GROSS.denominator),
  );
}
