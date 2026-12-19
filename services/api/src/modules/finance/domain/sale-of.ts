import { Money } from '@common/money/money';
import { netOfVat } from './net-of-vat';
import type { SaleAmounts } from './sale-amounts.type';

const BASIS_POINTS = 10_000;

/**
 * What an order's sale records (FIN-API-1): its items without VAT, and Jazlah's
 * commission on them at the order's rate, rounded half up, taken as a negative amount.
 * A negative base counts as zero.
 */
export function saleOf(itemsGross: Money, basisPoints: number): SaleAmounts {
  const sales = netOfVat(Money.of(Math.max(itemsGross.halalas, 0)));
  const commission = sales.multiplyByFraction(basisPoints, BASIS_POINTS);
  return { sales, commission: Money.zero().subtract(commission) };
}
