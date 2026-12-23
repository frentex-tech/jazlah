import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { CookingJob } from '../domain/cooking-job.type';
import type { CookingJobChanges } from '../domain/cooking-job-changes.type';
import type { CookingJobStatus } from '../domain/cooking-job-status.type';
import type { NewCookingJob } from '../domain/new-cooking-job.type';
import type {
  CookingJobDayFilter,
  CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { COOKING_JOB_INCLUDE } from './cooking-job-include.constants';
import { CookingJobMapper } from './cooking-job.mapper';

/**
 * `CookingJobRepository` on `cooking_jobs` and `cooking_job_items` (reading, never
 * writing, the job's order row: DECISIONS.md, KIT-API-2). A day list is keyset-paged by
 * `(due_at, id)` (index `cooking_jobs_due_date_status_idx` narrows the day); the finished
 * list by `(coalesce(picked_up_at, cancelled_at), id)` descending.
 */
@Injectable()
export class PrismaCookingJobRepository implements CookingJobRepository {
  constructor(private readonly db: DbContext) {}

  async create(job: NewCookingJob): Promise<CookingJob> {
    const row = await this.query(() =>
      this.db.client.cookingJob.create({
        data: {
          orderId: job.orderId,
          kitchenId: job.kitchenId,
          status: job.status,
          assignedBy: job.assignedBy,
          assignedAt: job.assignedAt,
          dueAt: job.dueAt,
          dueDate: CookingJobMapper.fromCalendarDate(job.dueDate),
          quantity: job.quantity,
          items: {
            create: job.items.map((item) => ({
              orderItemId: item.orderItemId,
              dishId: item.dishId,
              dishNameAr: item.dishName.ar,
              dishNameEn: item.dishName.en,
              quantity: item.quantity,
              servings: item.servings,
              dishCostHalalas: item.dishCost.halalas,
              notes: item.notes,
            })),
          },
        },
        include: COOKING_JOB_INCLUDE,
      }),
    );
    return CookingJobMapper.toJob(row);
  }

  findById(id: string): Promise<CookingJob | null> {
    return this.findOne({ id });
  }

  findOfOrder(orderId: string): Promise<CookingJob | null> {
    return this.findOne({ orderId });
  }

  async lockForWrite(id: string): Promise<CookingJob | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "cooking_jobs" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.findOne({ id });
  }

  async lockOfOrder(orderId: string): Promise<CookingJob | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "cooking_jobs" WHERE "order_id" = ${orderId}::uuid FOR UPDATE`,
    );
    return this.findOne({ orderId });
  }

  async update(id: string, changes: CookingJobChanges): Promise<CookingJob> {
    const { dueDate, meatCourier, ...rest } = changes;
    const row = await this.query(() =>
      this.db.client.cookingJob.update({
        where: { id },
        data: {
          ...rest,
          ...(dueDate === undefined
            ? {}
            : { dueDate: CookingJobMapper.fromCalendarDate(dueDate) }),
          ...(meatCourier === undefined
            ? {}
            : {
                meatCourierName: meatCourier?.name ?? null,
                meatCourierPhone: meatCourier?.phone ?? null,
              }),
        },
        include: COOKING_JOB_INCLUDE,
      }),
    );
    return CookingJobMapper.toJob(row);
  }

  async listOfDay(
    filter: CookingJobDayFilter,
    page: PageRequest,
  ): Promise<Page<CookingJob>> {
    const { cursor } = page;
    const rows = await this.query(() =>
      this.db.client.cookingJob.findMany({
        where: {
          dueDate: CookingJobMapper.fromCalendarDate(filter.date),
          ...(filter.status === undefined ? {} : { status: filter.status }),
          ...(filter.kitchenId === undefined
            ? {}
            : { kitchenId: filter.kitchenId }),
          ...(cursor === null
            ? {}
            : {
                OR: [
                  { dueAt: { gt: cursor.createdAt } },
                  { dueAt: cursor.createdAt, id: { gt: cursor.id } },
                ],
              }),
        },
        orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
        take: page.limit + 1,
        include: COOKING_JOB_INCLUDE,
      }),
    );
    const items = rows
      .slice(0, page.limit)
      .map((row) => CookingJobMapper.toJob(row));
    const last = items.at(-1);
    return {
      items,
      nextCursor:
        rows.length > page.limit && last !== undefined
          ? { createdAt: last.dueAt, id: last.id }
          : null,
    };
  }

  async listOfKitchen(
    kitchenId: string,
    from: string,
    to: string,
  ): Promise<CookingJob[]> {
    const rows = await this.query(() =>
      this.db.client.cookingJob.findMany({
        where: {
          kitchenId,
          status: { not: 'cancelled' },
          dueDate: {
            gte: CookingJobMapper.fromCalendarDate(from),
            lte: CookingJobMapper.fromCalendarDate(to),
          },
        },
        orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
        include: COOKING_JOB_INCLUDE,
      }),
    );
    return rows.map((row) => CookingJobMapper.toJob(row));
  }

  async listFinished(
    kitchenId: string,
    since: Date,
    page: PageRequest,
  ): Promise<Page<CookingJob>> {
    const { cursor } = page;
    const found = await this.query(
      () => this.db.client.$queryRaw<{ id: string; finishedAt: Date }[]>`
        SELECT "id", COALESCE("picked_up_at", "cancelled_at") AS "finishedAt"
        FROM "cooking_jobs"
        WHERE "kitchen_id" = ${kitchenId}::uuid
          AND "status" IN ('picked_up', 'cancelled')
          AND COALESCE("picked_up_at", "cancelled_at") >= ${since}
          AND (${cursor === null}
            OR (COALESCE("picked_up_at", "cancelled_at"), "id")
              < (${cursor?.createdAt ?? since}, ${cursor?.id ?? kitchenId}::uuid))
        ORDER BY 2 DESC, "id" DESC
        LIMIT ${page.limit + 1}`,
    );
    const shown = found.slice(0, page.limit);
    const rows = await this.query(() =>
      this.db.client.cookingJob.findMany({
        where: { id: { in: shown.map((row) => row.id) } },
        include: COOKING_JOB_INCLUDE,
      }),
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    const items = shown.flatMap((row) => {
      const job = byId.get(row.id);
      return job === undefined ? [] : [CookingJobMapper.toJob(job)];
    });
    const last = shown.at(-1);
    return {
      items,
      nextCursor:
        found.length > page.limit && last !== undefined
          ? { createdAt: last.finishedAt, id: last.id }
          : null,
    };
  }

  async countByDay(
    from: string,
    to: string,
  ): Promise<ReadonlyMap<string, number>> {
    const groups = await this.query(() =>
      this.db.client.cookingJob.groupBy({
        by: ['dueDate'],
        where: {
          status: { not: 'cancelled' },
          dueDate: {
            gte: CookingJobMapper.fromCalendarDate(from),
            lte: CookingJobMapper.fromCalendarDate(to),
          },
        },
        _count: { _all: true },
      }),
    );
    return new Map(
      groups.map((group) => [
        CookingJobMapper.toCalendarDate(group.dueDate),
        group._count._all,
      ]),
    );
  }

  async countByStatus(
    date: string,
  ): Promise<ReadonlyMap<CookingJobStatus, number>> {
    const groups = await this.query(() =>
      this.db.client.cookingJob.groupBy({
        by: ['status'],
        where: { dueDate: CookingJobMapper.fromCalendarDate(date) },
        _count: { _all: true },
      }),
    );
    return new Map(groups.map((group) => [group.status, group._count._all]));
  }

  async unassignedOn(dates: readonly string[]): Promise<CookingJob[]> {
    const rows = await this.query(() =>
      this.db.client.cookingJob.findMany({
        where: {
          status: 'unassigned',
          dueDate: {
            in: dates.map((date) => CookingJobMapper.fromCalendarDate(date)),
          },
        },
        orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
        include: COOKING_JOB_INCLUDE,
      }),
    );
    return rows.map((row) => CookingJobMapper.toJob(row));
  }

  private async findOne(
    where: Prisma.CookingJobWhereUniqueInput,
  ): Promise<CookingJob | null> {
    const row = await this.query(() =>
      this.db.client.cookingJob.findUnique({
        where,
        include: COOKING_JOB_INCLUDE,
      }),
    );
    return row === null ? null : CookingJobMapper.toJob(row);
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
