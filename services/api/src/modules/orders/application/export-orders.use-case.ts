import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { ExportedOrder } from '../domain/exported-order.type';
import type { OrderExportFilter } from '../domain/order-export-filter.type';
import {
  ORDER_REFUND_TOTALS,
  type OrderRefundTotals,
} from '../domain/ports/order-refund-totals.port';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

/**
 * The orders an admin exports (ADM-DSH-2, issue #114): placed from `from`'s Riyadh
 * midnight to the midnight after `to`, oldest first, each with its money and what its
 * succeeded refunds returned (QA M-13). The caller has checked the range (at most 31 days).
 */
@Injectable()
export class ExportOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(ORDER_REFUND_TOTALS) private readonly refunds: OrderRefundTotals,
  ) {}

  async execute(filter: OrderExportFilter): Promise<ExportedOrder[]> {
    const rows = await this.orders.listForExport({
      status: filter.status,
      vendorId: filter.vendorId,
      placed: {
        from: RiyadhCalendar.startOf(filter.from),
        to: RiyadhCalendar.startOf(RiyadhCalendar.addDays(filter.to, 1)),
      },
    });
    const refunded = await this.refunds.refundedOf(rows.map((row) => row.id));
    return rows.map((row) => ({
      ...row,
      refunded: Money.of(refunded.get(row.id) ?? 0).add(row.walletGivenBack),
    }));
  }
}
