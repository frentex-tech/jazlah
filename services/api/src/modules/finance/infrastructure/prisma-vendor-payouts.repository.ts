import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { NewPayout } from '../domain/new-payout.type';
import type { Payout } from '../domain/payout.type';
import type { PayoutFilter } from '../domain/payout-filter.type';
import type { PayoutTransfer } from '../domain/payout-transfer.type';
import type { VendorPayoutsRepository } from '../domain/ports/vendor-payouts.repository.port';
import { dateColumn, dayOf, toPayout } from './payout.mapper';

/**
 * `VendorPayoutsRepository` on `vendor_payouts`. One payout per store and payout day
 * (`vendor_payouts_vendor_id_scheduled_for_key`, `INSERT … ON CONFLICT DO NOTHING`);
 * paying is one conditional update, so two admins at once pay it once. Checks back up a
 * positive amount and a paid payout's transfer.
 */
@Injectable()
export class PrismaVendorPayoutsRepository implements VendorPayoutsRepository {
  constructor(private readonly db: DbContext) {}

  async createIfAbsent(payout: NewPayout): Promise<boolean> {
    const created = await this.query(() =>
      this.db.client.vendorPayout.createMany({
        data: {
          vendorId: payout.vendorId,
          amountHalalas: BigInt(payout.amount.halalas),
          status: payout.status,
          periodStart: dateColumn(payout.periodStart),
          periodEnd: dateColumn(payout.periodEnd),
          scheduledFor: dateColumn(payout.scheduledFor),
        },
        skipDuplicates: true,
      }),
    );
    return created.count === 1;
  }

  async unpaidTotal(vendorId: string): Promise<Money> {
    const sum = await this.query(() =>
      this.db.client.vendorPayout.aggregate({
        where: { vendorId, status: { in: UNPAID } },
        _sum: { amountHalalas: true },
      }),
    );
    return Money.of(Number(sum._sum.amountHalalas ?? 0n));
  }

  async unpaid(vendorId: string): Promise<Payout[]> {
    const rows = await this.query(() =>
      this.db.client.vendorPayout.findMany({
        where: { vendorId, status: { in: UNPAID } },
        orderBy: [{ scheduledFor: 'asc' }, { createdAt: 'asc' }],
      }),
    );
    return rows.map(toPayout);
  }

  async unpaidVendorIds(): Promise<string[]> {
    const rows = await this.query(() =>
      this.db.client.vendorPayout.findMany({
        where: { status: { in: UNPAID } },
        distinct: ['vendorId'],
        select: { vendorId: true },
      }),
    );
    return rows.map((row) => row.vendorId);
  }

  async lowerAmount(id: string, amount: Money): Promise<boolean> {
    const updated = await this.query(() =>
      this.db.client.vendorPayout.updateMany({
        where: { id, status: { in: UNPAID } },
        data: { amountHalalas: BigInt(amount.halalas) },
      }),
    );
    return updated.count === 1;
  }

  async removeUnpaid(id: string): Promise<boolean> {
    const removed = await this.query(() =>
      this.db.client.vendorPayout.deleteMany({
        where: { id, status: { in: UNPAID } },
      }),
    );
    return removed.count === 1;
  }

  async existsOn(vendorId: string, scheduledFor: string): Promise<boolean> {
    const count = await this.query(() =>
      this.db.client.vendorPayout.count({
        where: { vendorId, scheduledFor: dateColumn(scheduledFor) },
      }),
    );
    return count > 0;
  }

  countScheduled(): Promise<number> {
    return this.query(() =>
      this.db.client.vendorPayout.count({ where: { status: 'scheduled' } }),
    );
  }

  async nextScheduled(vendorId: string): Promise<Payout | null> {
    const row = await this.query(() =>
      this.db.client.vendorPayout.findFirst({
        where: { vendorId, status: 'scheduled' },
        orderBy: [{ scheduledFor: 'asc' }, { createdAt: 'asc' }],
      }),
    );
    return row === null ? null : toPayout(row);
  }

  async find(id: string): Promise<Payout | null> {
    const row = await this.query(() =>
      this.db.client.vendorPayout.findUnique({ where: { id } }),
    );
    return row === null ? null : toPayout(row);
  }

  async markPaid(id: string, transfer: PayoutTransfer): Promise<Payout | null> {
    const updated = await this.query(() =>
      this.db.client.vendorPayout.updateMany({
        where: { id, status: 'scheduled' },
        data: { status: 'paid', ...transfer },
      }),
    );
    return updated.count === 1 ? this.find(id) : null;
  }

  async syncHolds(suspendedVendorIds: readonly string[]): Promise<void> {
    const suspended = [...suspendedVendorIds];
    await this.query(async () => {
      await this.db.client.vendorPayout.updateMany({
        where: { status: 'scheduled', vendorId: { in: suspended } },
        data: { status: 'on_hold' },
      });
      await this.db.client.vendorPayout.updateMany({
        where: { status: 'on_hold', vendorId: { notIn: suspended } },
        data: { status: 'scheduled' },
      });
    });
  }

  async list(filter: PayoutFilter, page: PageRequest): Promise<Page<Payout>> {
    const rows = await this.query(() =>
      this.db.client.vendorPayout.findMany({
        where: { ...keysetAfter(page.cursor), ...whereOf(filter) },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    return { items: found.items.map(toPayout), nextCursor: found.nextCursor };
  }

  async listAll(filter: PayoutFilter): Promise<Payout[]> {
    const rows = await this.query(() =>
      this.db.client.vendorPayout.findMany({
        where: whereOf(filter),
        orderBy: [{ periodEnd: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      }),
    );
    return rows.map(toPayout);
  }

  settledThrough(vendorId: string): Promise<string | null> {
    return this.latestPeriodEnd({ vendorId, status: 'paid' });
  }

  lastPeriodEnd(vendorId: string): Promise<string | null> {
    return this.latestPeriodEnd({ vendorId });
  }

  private async latestPeriodEnd(where: {
    vendorId: string;
    status?: 'paid';
  }): Promise<string | null> {
    const latest = await this.query(() =>
      this.db.client.vendorPayout.aggregate({
        where,
        _max: { periodEnd: true },
      }),
    );
    return latest._max.periodEnd === null ? null : dayOf(latest._max.periodEnd);
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/** A payout not paid yet. */
const UNPAID: ('scheduled' | 'on_hold')[] = ['scheduled', 'on_hold'];

/** The `where` of a payout filter. */
function whereOf(filter: PayoutFilter) {
  return {
    ...(filter.status === null ? {} : { status: filter.status }),
    ...(filter.vendorId === null ? {} : { vendorId: filter.vendorId }),
    ...(filter.from === null && filter.to === null
      ? {}
      : {
          periodEnd: {
            ...(filter.from === null ? {} : { gte: dateColumn(filter.from) }),
            ...(filter.to === null ? {} : { lte: dateColumn(filter.to) }),
          },
        }),
  };
}
