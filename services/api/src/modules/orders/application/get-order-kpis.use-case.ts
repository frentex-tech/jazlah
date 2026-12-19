import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { OrderKpis } from '../domain/order-kpis.type';
import {
  ORDER_REFUND_TOTALS,
  type OrderRefundTotals,
} from '../domain/ports/order-refund-totals.port';
import {
  ORDER_STATS_REPOSITORY,
  type OrderStatsRepository,
} from '../domain/ports/order-stats.repository.port';

/** How many products the KPIs rank. */
const TOP_PRODUCTS = 10;

/**
 * Every store's sales and best-selling products over Riyadh days `from` to `to`, both
 * included (ADM-API-2, issue #112): from `from`'s midnight to the midnight after `to`.
 * `refundedHalalas` is what was refunded of the counted orders, succeeded refunds only
 * (`ORDER_REFUND_TOTALS`). The caller has checked the range. Reads only.
 */
@Injectable()
export class GetOrderKpisUseCase {
  constructor(
    @Inject(ORDER_STATS_REPOSITORY)
    private readonly stats: OrderStatsRepository,
    @Inject(ORDER_REFUND_TOTALS)
    private readonly refunds: OrderRefundTotals,
  ) {}

  async execute(from: CalendarDate, to: CalendarDate): Promise<OrderKpis> {
    const start = RiyadhCalendar.startOf(from);
    const end = RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1));
    const [{ orderIds, ...sales }, topProducts] = await Promise.all([
      this.stats.sumSales(start, end),
      this.stats.topProducts(start, end, TOP_PRODUCTS),
    ]);
    const refunded = await this.refunds.refundedOf(orderIds);
    return {
      sales: {
        ...sales,
        refundedHalalas: Money.sum(
          [...refunded.values()].map((halalas) => Money.of(halalas)),
        ).halalas,
      },
      topProducts,
    };
  }
}
