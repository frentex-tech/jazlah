import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { AdhaOrderFilter } from '../domain/adha-order-filter.type';
import type { AdhaSlotLineSum } from '../domain/adha-slot-line-sum.type';
import type { Order } from '../domain/order.type';
import type { AdhaOrderRepository } from '../domain/ports/adha-order.repository.port';
import { OrderMapper } from './order.mapper';
import { WITH_DETAILS } from './order-details-include.constants';

/** `AdhaOrderRepository` on tables `orders` and `order_items` (index `orders_adha_slot_id_idx`). */
@Injectable()
export class PrismaAdhaOrderRepository implements AdhaOrderRepository {
  constructor(private readonly db: DbContext) {}

  async sumLines(
    filter: AdhaOrderFilter,
    now: Date,
  ): Promise<AdhaSlotLineSum[]> {
    if (filter.slotIds.length === 0) return [];
    const vendorId = filter.vendorId ?? null;
    return this.query(
      () => this.db.client.$queryRaw<AdhaSlotLineSum[]>`
        SELECT o.adha_slot_id::text AS "slotId", o.vendor_id::text AS "vendorId",
          i.product_id::text AS "productId", sum(i.quantity)::int AS carcasses
        FROM orders o JOIN order_items i ON i.order_id = o.id
        WHERE o.adha_slot_id = ANY(${[...filter.slotIds]}::uuid[])
          AND (${vendorId}::uuid IS NULL OR o.vendor_id = ${vendorId}::uuid)
          AND o.status <> 'cancelled'
          AND (o.status <> 'pending_payment' OR o.expires_at IS NULL OR o.expires_at >= ${now})
        GROUP BY o.adha_slot_id, o.vendor_id, i.product_id`,
    );
  }

  async list(filter: AdhaOrderFilter, now: Date): Promise<Order[]> {
    if (filter.slotIds.length === 0) return [];
    const rows = await this.query(() =>
      this.db.client.order.findMany({
        where: {
          adhaSlotId: { in: [...filter.slotIds] },
          ...(filter.vendorId === undefined
            ? {}
            : { vendorId: filter.vendorId }),
          status: { not: 'cancelled' },
          OR: [
            { status: { not: 'pending_payment' } },
            { expiresAt: null },
            { expiresAt: { gte: now } },
          ],
        },
        include: WITH_DETAILS,
      }),
    );
    return rows.map((row) => OrderMapper.toOrder(row));
  }

  async releaseCancelled(slotIds: readonly string[]): Promise<number> {
    if (slotIds.length === 0) return 0;
    const { count } = await this.query(() =>
      this.db.client.order.updateMany({
        where: { adhaSlotId: { in: [...slotIds] }, status: 'cancelled' },
        data: { adhaSlotId: null },
      }),
    );
    return count;
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
