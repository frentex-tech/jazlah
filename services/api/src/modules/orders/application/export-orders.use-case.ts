import { Inject, Injectable } from '@nestjs/common';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { OrderExportFilter } from '../domain/order-export-filter.type';
import type { OrderSummary } from '../domain/order-summary.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

/**
 * The orders an admin exports (ADM-DSH-2, issue #114): placed from `from`'s Riyadh
 * midnight to the midnight after `to`, oldest first. The caller has checked the range
 * (at most 31 days).
 */
@Injectable()
export class ExportOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
  ) {}

  execute(filter: OrderExportFilter): Promise<OrderSummary[]> {
    return this.orders.listOldestFirst({
      status: filter.status,
      vendorId: filter.vendorId,
      placed: {
        from: RiyadhCalendar.startOf(filter.from),
        to: RiyadhCalendar.startOf(RiyadhCalendar.addDays(filter.to, 1)),
      },
    });
  }
}
