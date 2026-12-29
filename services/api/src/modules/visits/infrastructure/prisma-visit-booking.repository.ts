import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { VisitBookingRepository } from '../domain/ports/visit-bookings.port';
import type { VisitBookingChange } from '../domain/visit-booking-change.type';
import type { VisitBookingDraft } from '../domain/visit-booking-draft.type';
import type { VisitBookingListFilter } from '../domain/visit-booking-list-filter.type';
import { ACTIVE_VISIT_BOOKING_STATUSES } from '../domain/visit-booking-statuses.constants';
import type { VisitBooking } from '../domain/visit-booking.type';
import { toVisitBooking } from './visit-booking.mapper';
import { VisitScheduleMapper } from './visit-schedule.mapper';

const ACTIVE = [...ACTIVE_VISIT_BOOKING_STATUSES];

/**
 * `VisitBookingRepository` on `visit_bookings` and `visit_slot_loads`. Lists are keyset
 * pages on (`startsAt`, `id`); the page cursor's `createdAt` carries `startsAt`.
 */
@Injectable()
export class PrismaVisitBookingRepository implements VisitBookingRepository {
  constructor(private readonly db: DbContext) {}

  async findActive(
    userId: string,
    vendorId: string,
    date: string,
    startMinute: number,
  ): Promise<string | null> {
    const row = await this.query(() =>
      this.db.client.visitBooking.findFirst({
        where: {
          userId,
          vendorId,
          date: VisitScheduleMapper.toDateColumn(date),
          startMinute,
          status: { in: ACTIVE },
        },
        select: { id: true },
      }),
    );
    return row?.id ?? null;
  }

  async takeSeats(
    vendorId: string,
    date: string,
    startMinute: number,
    visitors: number,
    capacity: number,
  ): Promise<Readonly<{ remaining: number }> | null> {
    await this.query(
      () => this.db.client.$executeRaw`
        INSERT INTO "visit_slot_loads" ("vendor_id", "date", "start_minute")
        VALUES (${vendorId}::uuid, ${date}::date, ${startMinute})
        ON CONFLICT ("vendor_id", "date", "start_minute") DO NOTHING`,
    );
    const changed = await this.query(
      () => this.db.client.$executeRaw`
        UPDATE "visit_slot_loads"
        SET "visitors_booked" = "visitors_booked" + ${visitors}
        WHERE "vendor_id" = ${vendorId}::uuid AND "date" = ${date}::date
          AND "start_minute" = ${startMinute}
          AND "visitors_booked" + ${visitors} <= ${capacity}`,
    );
    if (changed === 1) return null;
    const load = await this.query(() =>
      this.db.client.visitSlotLoad.findUnique({
        where: {
          vendorId_date_startMinute: {
            vendorId,
            date: VisitScheduleMapper.toDateColumn(date),
            startMinute,
          },
        },
        select: { visitorsBooked: true },
      }),
    );
    return { remaining: Math.max(0, capacity - (load?.visitorsBooked ?? 0)) };
  }

  async releaseSeats(
    vendorId: string,
    date: string,
    startMinute: number,
    visitors: number,
  ): Promise<void> {
    await this.query(
      () => this.db.client.$executeRaw`
        UPDATE "visit_slot_loads"
        SET "visitors_booked" = GREATEST("visitors_booked" - ${visitors}, 0)
        WHERE "vendor_id" = ${vendorId}::uuid AND "date" = ${date}::date
          AND "start_minute" = ${startMinute}`,
    );
  }

  async create(draft: VisitBookingDraft): Promise<VisitBooking> {
    const row = await this.query(() =>
      this.db.client.visitBooking.create({
        data: { ...draft, date: VisitScheduleMapper.toDateColumn(draft.date) },
      }),
    );
    return toVisitBooking(row);
  }

  async find(id: string): Promise<VisitBooking | null> {
    const row = await this.query(() =>
      this.db.client.visitBooking.findUnique({ where: { id } }),
    );
    return row === null ? null : toVisitBooking(row);
  }

  async lockForWrite(id: string): Promise<VisitBooking | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "visit_bookings" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.find(id);
  }

  async update(id: string, change: VisitBookingChange): Promise<VisitBooking> {
    const row = await this.query(() =>
      this.db.client.visitBooking.update({ where: { id }, data: change }),
    );
    return toVisitBooking(row);
  }

  async listOfCustomer(
    userId: string,
    when: 'upcoming' | 'past',
    today: string,
    page: PageRequest,
  ): Promise<Page<VisitBooking>> {
    const upcoming: Prisma.VisitBookingWhereInput = {
      status: { in: ACTIVE },
      date: { gte: VisitScheduleMapper.toDateColumn(today) },
    };
    return this.page(
      { userId, ...(when === 'upcoming' ? upcoming : { NOT: upcoming }) },
      when === 'upcoming' ? 'asc' : 'desc',
      page,
    );
  }

  list(
    filter: VisitBookingListFilter,
    page: PageRequest,
  ): Promise<Page<VisitBooking>> {
    const date =
      filter.from === undefined && filter.to === undefined
        ? undefined
        : {
            ...(filter.from === undefined
              ? {}
              : { gte: VisitScheduleMapper.toDateColumn(filter.from) }),
            ...(filter.to === undefined
              ? {}
              : { lte: VisitScheduleMapper.toDateColumn(filter.to) }),
          };
    return this.page(
      {
        ...(filter.vendorId === undefined ? {} : { vendorId: filter.vendorId }),
        ...(filter.statuses === undefined
          ? {}
          : { status: { in: [...filter.statuses] } }),
        ...(date === undefined ? {} : { date }),
        ...(filter.bookedOnly ? { bookedAt: { not: null } } : {}),
      },
      'asc',
      page,
    );
  }

  async pendingExpired(now: Date, limit: number): Promise<string[]> {
    const rows = await this.query(() =>
      this.db.client.visitBooking.findMany({
        where: { status: 'pending_payment', paymentExpiresAt: { lte: now } },
        orderBy: { paymentExpiresAt: 'asc' },
        take: limit,
        select: { id: true },
      }),
    );
    return rows.map((row) => row.id);
  }

  async bookedStartingBetween(from: Date, to: Date): Promise<string[]> {
    const rows = await this.query(() =>
      this.db.client.visitBooking.findMany({
        where: { status: 'booked', startsAt: { gt: from, lte: to } },
        orderBy: { startsAt: 'asc' },
        select: { id: true },
      }),
    );
    return rows.map((row) => row.id);
  }

  async toClose(
    checkedInBefore: string,
    bookedUpTo: string,
  ): Promise<string[]> {
    const rows = await this.query(() =>
      this.db.client.visitBooking.findMany({
        where: {
          OR: [
            {
              status: 'checked_in',
              date: { lt: VisitScheduleMapper.toDateColumn(checkedInBefore) },
            },
            {
              status: 'booked',
              date: { lte: VisitScheduleMapper.toDateColumn(bookedUpTo) },
            },
          ],
        },
        orderBy: { startsAt: 'asc' },
        select: { id: true },
      }),
    );
    return rows.map((row) => row.id);
  }

  async creditLapsed(
    completedAfter: Date,
    completedUpTo: Date,
  ): Promise<string[]> {
    const rows = await this.query(() =>
      this.db.client.visitBooking.findMany({
        where: {
          status: 'completed',
          feeCreditAvailable: true,
          feeHalalas: { gt: 0 },
          feePaidAt: { not: null },
          refundStatus: null,
          completedAt: { gt: completedAfter, lte: completedUpTo },
          creditedAnimals: { none: {} },
        },
        orderBy: { completedAt: 'asc' },
        select: { id: true },
      }),
    );
    if (rows.length === 0) return [];
    // Skip what an earlier run already sent (OutboxVisitEarnings' key), so the 15-minute job doesn't relock them.
    const keyOf = (id: string) => `visit-earning:visit-fee:${id}`;
    const sent = await this.query(() =>
      this.db.client.outboxEvent.findMany({
        where: { sourceKey: { in: rows.map((row) => keyOf(row.id)) } },
        select: { sourceKey: true },
      }),
    );
    const done = new Set(sent.map((row) => row.sourceKey));
    return rows.map((row) => row.id).filter((id) => !done.has(keyOf(id)));
  }

  private async page(
    where: Prisma.VisitBookingWhereInput,
    order: 'asc' | 'desc',
    page: PageRequest,
  ): Promise<Page<VisitBooking>> {
    const cursor = page.cursor;
    const after =
      cursor === null
        ? {}
        : {
            OR: [
              {
                startsAt:
                  order === 'asc'
                    ? { gt: cursor.createdAt }
                    : { lt: cursor.createdAt },
              },
              {
                startsAt: cursor.createdAt,
                id: order === 'asc' ? { gt: cursor.id } : { lt: cursor.id },
              },
            ],
          };
    const rows = await this.query(() =>
      this.db.client.visitBooking.findMany({
        where: { AND: [where, after] },
        orderBy: [{ startsAt: order }, { id: order }],
        take: page.limit + 1,
      }),
    );
    const items = rows.slice(0, page.limit).map(toVisitBooking);
    const last = items.at(-1);
    return {
      items,
      nextCursor:
        rows.length > page.limit && last !== undefined
          ? { createdAt: last.startsAt, id: last.id }
          : null,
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
