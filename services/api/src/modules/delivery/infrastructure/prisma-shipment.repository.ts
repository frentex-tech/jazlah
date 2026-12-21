import { Prisma } from '@infra/database/generated/prisma/client';
import { codSettlementTotal } from '../domain/cod-settlement-total';
import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { Page } from '@common/pagination/page.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import type { ShipmentRepository } from '../domain/ports/shipment.repository.port';
import type { NewShipment } from '../domain/new-shipment.type';
import type { NewCodSettlement } from '../domain/new-cod-settlement.type';
import type { ShipmentStatus } from '../domain/shipment-status.type';
import type { Shipment } from '../domain/shipment.type';
import type { ShipmentListFilter } from '../domain/shipment-list-filter.type';
import type { CodSettlement } from '../domain/cod-settlement.type';
import type { CodOutstanding } from '../domain/cod-outstanding.type';
import type { CodTotals } from '../domain/cod-totals.type';
import { ShipmentMapper } from './shipment.mapper';

/** Locks are taken by the owning use case: order first, shipment second. Cash rows are append-only. */
@Injectable()
export class PrismaShipmentRepository implements ShipmentRepository {
  constructor(private readonly db: DbContext) {}

  async find(id: string, vendorId?: string): Promise<Shipment | null> {
    const row = await this.query(() =>
      this.db.client.shipment.findFirst({
        where: { id, vendorId },
        include: {
          history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
        },
      }),
    );
    return row === null ? null : ShipmentMapper.shipment(row);
  }
  async activeOfOrder(orderId: string): Promise<Shipment | null> {
    const row = await this.query(() =>
      this.db.client.shipment.findFirst({
        where: { orderId, active: true },
        include: {
          history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
        },
      }),
    );
    return row === null ? null : ShipmentMapper.shipment(row);
  }
  async countOfOrder(orderId: string): Promise<number> {
    return this.query(() =>
      this.db.client.shipment.count({ where: { orderId } }),
    );
  }
  async list(
    { vendorId, orderId, statuses, from, to }: ShipmentListFilter,
    page: PageRequest,
  ): Promise<Page<Shipment>> {
    const day = (date: string | undefined): Date | undefined =>
      date === undefined ? undefined : new Date(`${date}T00:00:00Z`);
    const rows = await this.query(() =>
      this.db.client.shipment.findMany({
        where: {
          vendorId,
          orderId,
          status: statuses === undefined ? undefined : { in: [...statuses] },
          // The order's delivery day: a date column holding the Riyadh day.
          order:
            from === undefined && to === undefined
              ? undefined
              : { fulfilmentDate: { gte: day(from), lte: day(to) } },
          ...keysetAfter(page.cursor),
        },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
        include: {
          history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
        },
      }),
    );
    return toPage(
      rows.map((row) => ShipmentMapper.shipment(row)),
      page.limit,
    );
  }
  async create(input: NewShipment): Promise<Shipment> {
    const row = await this.query(() =>
      this.db.client.shipment.create({
        data: {
          ...input,
          codAmountHalalas: BigInt(input.codAmountHalalas),
          history: { create: { toStatus: 'created' } },
        },
        include: { history: true },
      }),
    );
    return ShipmentMapper.shipment(row);
  }
  async change(
    id: string,
    status: ShipmentStatus,
    actorId: string | null,
    courier?: { courierName: string; courierPhone: string },
  ): Promise<Shipment> {
    const previous = await this.find(id);
    if (previous === null) throw new AppError(ErrorCode.NOT_FOUND);
    if (previous.status === status && courier === undefined) return previous;
    const last = previous.history.at(-1)?.createdAt.getTime() ?? 0;
    const at = new Date(Math.max(Date.now(), last + 1));
    const row = await this.query(() =>
      this.db.client.shipment.update({
        where: { id },
        data: {
          status,
          ...courier,
          active: !['cancelled', 'returned', 'delivered'].includes(status),
          history: {
            create: {
              fromStatus: previous.status,
              toStatus: status,
              actorId,
              createdAt: at,
            },
          },
        },
        include: {
          history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
        },
      }),
    );
    if (status === 'delivered' && row.codAmountHalalas > 0n) {
      await this.query(() =>
        this.db.client.shipmentCashCollection.create({
          data: { shipmentId: id, amountHalalas: row.codAmountHalalas },
        }),
      );
    }
    return ShipmentMapper.shipment(row);
  }
  async claimDispatch(id: string): Promise<boolean> {
    const result = await this.query(() =>
      this.db.client.shipment.updateMany({
        where: { id, active: true, dispatchStartedAt: null },
        data: { dispatchStartedAt: new Date() },
      }),
    );
    return result.count === 1;
  }
  async recordDispatch(id: string, externalId: string | null): Promise<void> {
    await this.query(() =>
      this.db.client.shipment.update({
        where: { id },
        data: { externalId, dispatchedAt: new Date() },
      }),
    );
  }
  async outstanding(): Promise<CodOutstanding> {
    // The report use case wraps all relation reads in one repeatable snapshot.
    const rows = await this.query(() =>
      this.db.client.shipmentCashCollection.findMany({
        where: {
          shipment: {
            OR: [
              { settlementItem: null },
              { settlementItem: { settlement: { status: 'pending' } } },
            ],
          },
        },
        include: { shipment: { include: { settlementItem: true } } },
        orderBy: { id: 'asc' },
      }),
    );
    const items = rows.map((row) => ({
      shipmentId: row.shipmentId,
      orderId: row.shipment.orderId,
      provider: row.shipment.provider,
      amountHalalas: Money.of(Number(row.amountHalalas)).halalas,
      settlementId: row.shipment.settlementItem?.settlementId ?? null,
    }));
    return {
      items,
      totalHalalas: Money.sum(items.map((item) => Money.of(item.amountHalalas)))
        .halalas,
    };
  }
  async collectedOf(orderId: string): Promise<number> {
    const { _sum } = await this.query(() =>
      this.db.client.shipmentCashCollection.aggregate({
        where: { shipment: { orderId } },
        _sum: { amountHalalas: true },
      }),
    );
    return Money.of(Number(_sum.amountHalalas ?? 0n)).halalas;
  }

  async codTotals(from: Date, to: Date): Promise<CodTotals> {
    const where = { createdAt: { gte: from, lt: to } };
    const collected = await this.query(() =>
      this.db.client.shipmentCashCollection.aggregate({
        where,
        _count: { _all: true },
        _sum: { amountHalalas: true },
      }),
    );
    const settled = await this.query(() =>
      this.db.client.shipmentCashCollection.aggregate({
        where: {
          ...where,
          shipment: { settlementItem: { settlement: { status: 'settled' } } },
        },
        _sum: { amountHalalas: true },
      }),
    );
    return {
      shipments: collected._count._all,
      collectedHalalas: Number(collected._sum.amountHalalas ?? 0n),
      settledHalalas: Number(settled._sum.amountHalalas ?? 0n),
    };
  }

  async createSettlement(input: NewCodSettlement): Promise<CodSettlement> {
    // Sorted locks prevent cycles between overlapping batches; no order locks here.
    const ids = [...input.shipmentIds].sort();
    const rows = await this.query(() =>
      this.db.client.$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT id FROM shipments WHERE id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))}) ORDER BY id FOR UPDATE`,
      ),
    );
    if (rows.length !== ids.length) throw new AppError(ErrorCode.NOT_FOUND);
    const shipments = await this.query(() =>
      this.db.client.shipment.findMany({
        where: { id: { in: ids } },
        include: { collection: true, settlementItem: true },
      }),
    );
    const total = codSettlementTotal(
      input.provider,
      shipments.map((row) => ({
        provider: row.provider,
        status: row.status,
        collectedHalalas:
          row.collection === null ? null : Number(row.collection.amountHalalas),
        reserved: row.settlementItem !== null,
      })),
    );
    const existing = await this.query(() =>
      this.db.client.codSettlement.findUnique({
        where: {
          provider_reference: {
            provider: input.provider,
            reference: input.reference,
          },
        },
      }),
    );
    if (existing !== null) throw new AppError(ErrorCode.CONFLICT);
    const row = await this.query(() =>
      this.db.client.codSettlement.create({
        data: {
          provider: input.provider,
          reference: input.reference,
          period: input.period,
          totalHalalas: BigInt(total.halalas),
          items: { create: ids.map((shipmentId) => ({ shipmentId })) },
        },
        include: { items: true },
      }),
    );
    return ShipmentMapper.settlement(row);
  }
  async settle(id: string): Promise<CodSettlement> {
    const locked = await this.query(
      () =>
        this.db.client.$queryRaw<
          { id: string }[]
        >`SELECT id FROM cod_settlements WHERE id = ${id}::uuid FOR UPDATE`,
    );
    if (locked.length === 0) throw new AppError(ErrorCode.NOT_FOUND);
    await this.query(() =>
      this.db.client.codSettlement.updateMany({
        where: { id, status: 'pending' },
        data: { status: 'settled', settledAt: new Date() },
      }),
    );
    const row = await this.query(() =>
      this.db.client.codSettlement.findUnique({
        where: { id },
        include: { items: true },
      }),
    );
    if (row === null) throw new AppError(ErrorCode.NOT_FOUND);
    return ShipmentMapper.settlement(row);
  }
  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
