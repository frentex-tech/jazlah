import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { CHARITY_SACRIFICE_STATUSES } from '../domain/charity-sacrifice-statuses.constants';
import type { CharityExecution } from '../domain/charity-execution.type';
import type { CharitySacrifice } from '../domain/charity-sacrifice.type';
import type { NewCharitySacrifice } from '../domain/new-charity-sacrifice.type';
import type { CharitySacrificeRepository } from '../domain/ports/charity-sacrifice.repository.port';
import {
  type SacrificeShares,
  type SacrificeWithProofs,
  toCharitySacrifice,
} from './charity.mapper';

const WITH_PROOFS = {
  proofs: { orderBy: { position: 'asc' }, select: { kind: true, url: true } },
} as const satisfies Prisma.CharitySacrificeInclude;

/**
 * `CharitySacrificeRepository` on `charity_sacrifices`. Shares taken are summed from
 * `charity_contributions` at read time (paid, plus pending ones whose hold has not
 * ended), so an ended hold frees its shares with no write.
 */
@Injectable()
export class PrismaCharitySacrificeRepository implements CharitySacrificeRepository {
  constructor(private readonly db: DbContext) {}

  async lockSacrifice(id: string, now: Date): Promise<CharitySacrifice | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "charity_sacrifices" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.findSacrifice(id, now);
  }

  async findSacrifice(id: string, now: Date): Promise<CharitySacrifice | null> {
    return (await this.findSacrifices([id], now)).get(id) ?? null;
  }

  async findSacrifices(
    ids: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, CharitySacrifice>> {
    if (ids.length === 0) return new Map();
    const rows = await this.query(() =>
      this.db.client.charitySacrifice.findMany({
        where: { id: { in: [...ids] } },
        include: WITH_PROOFS,
      }),
    );
    return this.withShares(rows, now).then(
      (sacrifices) => new Map(sacrifices.map((s) => [s.id, s])),
    );
  }

  async listSacrifices(
    status: (typeof CHARITY_SACRIFICE_STATUSES)[number] | null,
    page: PageRequest,
    now: Date,
  ): Promise<Page<CharitySacrifice>> {
    const rows = await this.query(() =>
      this.db.client.charitySacrifice.findMany({
        where: {
          ...(status === null ? {} : { status }),
          ...keysetAfter(page.cursor),
        },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
        include: WITH_PROOFS,
      }),
    );
    const found = toPage(rows, page.limit);
    return {
      items: await this.withShares(found.items, now),
      nextCursor: found.nextCursor,
    };
  }

  async createSacrifice(
    sacrifice: NewCharitySacrifice,
  ): Promise<CharitySacrifice> {
    const row = await this.query(() =>
      this.db.client.charitySacrifice.create({
        data: {
          animal: sacrifice.animal,
          totalShares: sacrifice.totalShares,
          priceHalalasPerShare: sacrifice.pricePerShare.halalas,
        },
      }),
    );
    return toCharitySacrifice({ ...row, proofs: [] }, { paid: 0, held: 0 });
  }

  async markFull(id: string): Promise<void> {
    await this.query(() =>
      this.db.client.charitySacrifice.updateMany({
        where: { id, status: 'open' },
        data: { status: 'full' },
      }),
    );
  }

  async markExecuted(
    id: string,
    at: Date,
    execution: CharityExecution,
  ): Promise<void> {
    const area = execution.distributionArea;
    await this.query(() =>
      this.db.client.charitySacrifice.updateMany({
        where: { id, status: 'full' },
        data: {
          status: 'executed',
          executedAt: at,
          slaughteredAt:
            execution.slaughteredAt === null
              ? null
              : new Date(`${execution.slaughteredAt}T00:00:00.000Z`),
          distributionAreaAr: area?.ar ?? null,
          distributionAreaEn: area?.en ?? null,
          familiesServed: execution.familiesServed,
        },
      }),
    );
    await this.query(() =>
      this.db.client.charitySacrificeProof.createMany({
        data: execution.proof.map((proof, position) => ({
          sacrificeId: id,
          mediaId: proof.mediaId,
          kind: proof.kind,
          url: proof.url,
          position,
        })),
      }),
    );
  }

  async anyOpen(): Promise<boolean> {
    const row = await this.query(() =>
      this.db.client.charitySacrifice.findFirst({
        where: { status: 'open' },
        select: { id: true },
      }),
    );
    return row !== null;
  }

  private async withShares(
    rows: readonly SacrificeWithProofs[],
    now: Date,
  ): Promise<CharitySacrifice[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);
    const [paid, held] = await Promise.all([
      this.sumShares({ sacrificeId: { in: ids }, status: 'paid' }),
      this.sumShares({
        sacrificeId: { in: ids },
        status: 'pending_payment',
        expiresAt: { gt: now },
      }),
    ]);
    return rows.map((row) => {
      const shares: SacrificeShares = {
        paid: paid.get(row.id) ?? 0,
        held: held.get(row.id) ?? 0,
      };
      return toCharitySacrifice(row, shares);
    });
  }

  private async sumShares(
    where: Prisma.CharityContributionWhereInput,
  ): Promise<Map<string, number>> {
    const groups = await this.query(() =>
      this.db.client.charityContribution.groupBy({
        by: ['sacrificeId'],
        where,
        _sum: { shares: true },
      }),
    );
    return new Map(
      groups.map((group) => [group.sacrificeId, group._sum.shares ?? 0]),
    );
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
