import { Money } from '@common/money/money';
import { netOfVat } from './net-of-vat';
import type { SaleAmounts } from './sale-amounts.type';

const BASIS_POINTS = 10_000;

/**
 * What a refund takes back from an order's sale (FIN-API-1): the refund without VAT, at
 * most the sales still recorded for the order, and the commission on that at the order's
 * rate, at most the commission still taken. `left` is the order's sale plus its earlier
 * refunds, as recorded; a refund of the delivery fee or of points finds nothing left
 * once the items are refunded. Signed as a refund entry: sales negative, commission
 * positive (zero when nothing is left).
 */
export function refundShareOf(
  refundGross: Money,
  left: SaleAmounts,
  basisPoints: number,
): SaleAmounts {
  const salesLeft = Money.of(Math.max(left.sales.halalas, 0));
  const commissionLeft = Money.of(Math.max(-left.commission.halalas, 0));
  const sales = Money.min([netOfVat(refundGross), salesLeft]) ?? Money.zero();
  const commission =
    Money.min([
      sales.multiplyByFraction(basisPoints, BASIS_POINTS),
      commissionLeft,
    ]) ?? Money.zero();
  return { sales: Money.zero().subtract(sales), commission };
}
