import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { CharityReport } from '../domain/charity-report.type';
import type { CharityReports } from '../domain/ports/charity-report.port';

/** `CharityReports` from `charity_contributions` and `charity_sacrifices`. */
@Injectable()
export class PrismaCharityReports implements CharityReports {
  constructor(private readonly db: DbContext) {}

  async report(from: Date, to: Date): Promise<CharityReport> {
    const paid = { status: 'paid' as const, paidAt: { gte: from, lt: to } };
    const [totals, contributors, executed, full, open] = await Promise.all([
      this.query(() =>
        this.db.client.charityContribution.aggregate({
          where: paid,
          _count: { _all: true },
          _sum: { shares: true, amountHalalas: true },
        }),
      ),
      this.query(() =>
        this.db.client.charityContribution.groupBy({
          by: ['userId'],
          where: paid,
        }),
      ),
      this.query(() =>
        this.db.client.charitySacrifice.aggregate({
          where: { status: 'executed', executedAt: { gte: from, lt: to } },
          _count: { _all: true },
          _sum: { familiesServed: true },
        }),
      ),
      this.query(() =>
        this.db.client.charitySacrifice.count({ where: { status: 'full' } }),
      ),
      this.query(() =>
        this.db.client.charitySacrifice.count({ where: { status: 'open' } }),
      ),
    ]);
    return {
      contributionsCount: totals._count._all,
      sharesSold: totals._sum.shares ?? 0,
      amount: Money.of(Number(totals._sum.amountHalalas ?? 0n)),
      contributorsCount: contributors.length,
      sacrificesExecuted: executed._count._all,
      familiesServed: executed._sum.familiesServed ?? 0,
      sacrificesFull: full,
      sacrificesOpen: open,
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
