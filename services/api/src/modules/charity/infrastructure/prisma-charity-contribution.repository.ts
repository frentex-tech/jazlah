import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { CharityContribution } from '../domain/charity-contribution.type';
import type { NewCharityContribution } from '../domain/new-charity-contribution.type';
import type { CharityContributionRepository } from '../domain/ports/charity-contribution.repository.port';
import { toCharityContribution } from './charity.mapper';

/** `CharityContributionRepository` on `charity_contributions`. */
@Injectable()
export class PrismaCharityContributionRepository implements CharityContributionRepository {
  constructor(private readonly db: DbContext) {}

  async findByKey(
    userId: string,
    idempotencyKey: string,
  ): Promise<CharityContribution | null> {
    const row = await this.query(() =>
      this.db.client.charityContribution.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey } },
      }),
    );
    return row === null ? null : toCharityContribution(row);
  }

  async createContribution(
    contribution: NewCharityContribution,
  ): Promise<CharityContribution> {
    const row = await this.query(() =>
      this.db.client.charityContribution.create({
        data: {
          userId: contribution.userId,
          sacrificeId: contribution.sacrificeId,
          shares: contribution.shares,
          amountHalalas: BigInt(contribution.amount.halalas),
          intention: contribution.intention,
          onBehalfOf: contribution.onBehalfOf,
          expiresAt: contribution.expiresAt,
          idempotencyKey: contribution.idempotencyKey,
          createdAt: contribution.createdAt,
        },
      }),
    );
    return toCharityContribution(row);
  }

  async findContribution(id: string): Promise<CharityContribution | null> {
    const row = await this.query(() =>
      this.db.client.charityContribution.findUnique({ where: { id } }),
    );
    return row === null ? null : toCharityContribution(row);
  }

  async lockContribution(id: string): Promise<CharityContribution | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "charity_contributions" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.findContribution(id);
  }

  listOfUser(
    userId: string,
    page: PageRequest,
  ): Promise<Page<CharityContribution>> {
    return this.page({ userId }, page);
  }

  listOfSacrifice(
    sacrificeId: string,
    page: PageRequest,
  ): Promise<Page<CharityContribution>> {
    return this.page({ sacrificeId }, page);
  }

  async paidContributorIds(sacrificeId: string): Promise<string[]> {
    const rows = await this.query(() =>
      this.db.client.charityContribution.findMany({
        where: { sacrificeId, status: 'paid' },
        distinct: ['userId'],
        select: { userId: true },
      }),
    );
    return rows.map(({ userId }) => userId);
  }

  async markPaid(id: string, at: Date): Promise<void> {
    await this.query(() =>
      this.db.client.charityContribution.update({
        where: { id },
        data: { status: 'paid', paidAt: at, expiresAt: null },
      }),
    );
  }

  async markFailed(id: string): Promise<void> {
    await this.query(() =>
      this.db.client.charityContribution.update({
        where: { id },
        data: { status: 'failed', expiresAt: null },
      }),
    );
  }

  async heldOfUser(userId: string, now: Date): Promise<CharityContribution[]> {
    const rows = await this.query(() =>
      this.db.client.charityContribution.findMany({
        where: { userId, status: 'pending_payment', expiresAt: { gt: now } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
    );
    return rows.map(toCharityContribution);
  }

  async expiredHolds(now: Date, limit: number): Promise<CharityContribution[]> {
    const rows = await this.query(() =>
      this.db.client.charityContribution.findMany({
        where: { status: 'pending_payment', expiresAt: { lte: now } },
        orderBy: [{ expiresAt: 'asc' }, { id: 'asc' }],
        take: limit,
      }),
    );
    return rows.map(toCharityContribution);
  }

  private async page(
    where: Prisma.CharityContributionWhereInput,
    page: PageRequest,
  ): Promise<Page<CharityContribution>> {
    const rows = await this.query(() =>
      this.db.client.charityContribution.findMany({
        where: { ...where, ...keysetAfter(page.cursor) },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    return {
      items: found.items.map(toCharityContribution),
      nextCursor: found.nextCursor,
    };
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
