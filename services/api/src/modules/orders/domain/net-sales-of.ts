import { Money } from '@common/money/money';
import type { OrderSalesTotals } from './order-sales-totals.type';

/**
 * Sales net of what was refunded of them, and the average per order (rounded down); the
 * one rule of the admin KPIs and the dashboard overview, so the two agree. The average is
 * null without orders and zero when refunds exceed the sales (never negative).
 */
export function netSalesOf(
  totals: OrderSalesTotals,
): Readonly<{ net: Money; average: Money | null }> {
  const net = Money.of(totals.totalHalalas).subtract(
    Money.of(totals.refundedHalalas),
  );
  if (totals.orders === 0) {
    return { net, average: null };
  }
  return {
    net,
    average:
      net.halalas < 0
        ? Money.zero()
        : net.multiplyByFractionDown(1, totals.orders),
  };
}
