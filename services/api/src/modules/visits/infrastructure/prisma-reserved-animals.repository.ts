import { Injectable } from '@nestjs/common';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { mapConstraintViolation } from '@infra/database/map-constraint-violation';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { NewReservedAnimal } from '../domain/new-reserved-animal.type';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import type { ReservedAnimalListFilter } from '../domain/reserved-animal-list-filter.type';
import type { ReservedAnimalRepository } from '../domain/ports/reserved-animal-repository.port';
import {
  toReservedAnimal,
  toReservedAnimalData,
} from './reserved-animal.mapper';

/**
 * Which known constraints become which codes. The credit index (partial: live rows only)
 * is hit only by two registrations from one booking racing past `hasTakenCredit`:
 * TRANSACTION_CONFLICT, and the vendor's retry reads the credit as taken (credit 0). A
 * cancelled credited animal is outside the index, but `hasTakenCredit` still counts it.
 */
const CONSTRAINT_CODES = {
  reserved_animals_vendor_id_tag_number_key: ErrorCode.ANIMAL_TAG_TAKEN,
  reserved_animals_credited_booking_id_key: ErrorCode.TRANSACTION_CONFLICT,
} as const;

/**
 * `ReservedAnimalRepository` on `reserved_animals`. Lists use the `(vendor_id|user_id,
 * registered_at desc, id desc)` indexes; the cursor's `createdAt` carries `registeredAt`.
 */
@Injectable()
export class PrismaReservedAnimalsRepository implements ReservedAnimalRepository {
  constructor(private readonly db: DbContext) {}

  async create(animal: NewReservedAnimal): Promise<ReservedAnimal> {
    try {
      return toReservedAnimal(
        await this.db.client.reservedAnimal.create({
          data: toReservedAnimalData(animal),
        }),
      );
    } catch (error) {
      mapConstraintViolation(error, CONSTRAINT_CODES);
    }
  }

  async hasTakenCredit(bookingId: string): Promise<boolean> {
    try {
      const found = await this.db.client.reservedAnimal.findFirst({
        where: { creditedBookingId: bookingId },
        select: { id: true },
      });
      return found !== null;
    } catch (error) {
      mapPrismaError(error);
    }
  }

  async bookingsWithTakenCredit(
    bookingIds: readonly string[],
  ): Promise<ReadonlySet<string>> {
    if (bookingIds.length === 0) return new Set();
    try {
      const rows = await this.db.client.reservedAnimal.findMany({
        where: { creditedBookingId: { in: [...bookingIds] } },
        select: { creditedBookingId: true },
        distinct: ['creditedBookingId'],
      });
      return new Set(rows.flatMap((row) => row.creditedBookingId ?? []));
    } catch (error) {
      mapPrismaError(error);
    }
  }

  async listForBooking(bookingId: string): Promise<ReservedAnimal[]> {
    try {
      const rows = await this.db.client.reservedAnimal.findMany({
        where: { bookingId },
        orderBy: [{ registeredAt: 'asc' }, { id: 'asc' }],
      });
      return rows.map(toReservedAnimal);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  findById(id: string): Promise<ReservedAnimal | null> {
    return this.findOne({ id });
  }

  findForUser(id: string, userId: string): Promise<ReservedAnimal | null> {
    return this.findOne({ id, userId });
  }

  findForVendor(id: string, vendorId: string): Promise<ReservedAnimal | null> {
    return this.findOne({ id, vendorId });
  }

  async lockForWrite(id: string): Promise<ReservedAnimal | null> {
    try {
      const rows = await this.db.client.$queryRaw<unknown[]>`
        SELECT 1 FROM "reserved_animals" WHERE "id" = ${id}::uuid FOR UPDATE`;
      return rows.length === 1 ? this.findById(id) : null;
    } catch (error) {
      mapPrismaError(error);
    }
  }

  async save(animal: ReservedAnimal): Promise<ReservedAnimal> {
    try {
      return toReservedAnimal(
        await this.db.client.reservedAnimal.update({
          where: { id: animal.id },
          data: toReservedAnimalData(animal),
        }),
      );
    } catch (error) {
      mapConstraintViolation(error, CONSTRAINT_CODES);
    }
  }

  findByOrderId(orderId: string): Promise<ReservedAnimal | null> {
    return this.findOne({ orderId });
  }

  findByOccasionRequestId(requestId: string): Promise<ReservedAnimal | null> {
    return this.findOne({ occasionRequestId: requestId });
  }

  async recordOrder(animalId: string, orderId: string): Promise<void> {
    try {
      await this.db.client.reservedAnimalOrder.create({
        data: { animalId, orderId },
      });
    } catch (error) {
      mapPrismaError(error);
    }
  }

  listForUser(
    userId: string,
    filter: ReservedAnimalListFilter,
    page: PageRequest,
  ): Promise<Page<ReservedAnimal>> {
    return this.list({ userId }, filter, page);
  }

  listForVendor(
    vendorId: string,
    filter: ReservedAnimalListFilter,
    page: PageRequest,
  ): Promise<Page<ReservedAnimal>> {
    return this.list({ vendorId }, filter, page);
  }

  private async findOne(
    where: Prisma.ReservedAnimalWhereInput,
  ): Promise<ReservedAnimal | null> {
    try {
      const row = await this.db.client.reservedAnimal.findFirst({ where });
      return row === null ? null : toReservedAnimal(row);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  private async list(
    owner: Prisma.ReservedAnimalWhereInput,
    filter: ReservedAnimalListFilter,
    page: PageRequest,
  ): Promise<Page<ReservedAnimal>> {
    const cursor = page.cursor;
    try {
      const rows = await this.db.client.reservedAnimal.findMany({
        where: {
          ...owner,
          ...(filter.status === undefined ? {} : { status: filter.status }),
          ...(filter.bookingId === undefined
            ? {}
            : { bookingId: filter.bookingId }),
          // keysetAfter on `registeredAt`, the list's order (keyset-after.ts).
          ...(cursor === null
            ? {}
            : {
                registeredAt: { lte: cursor.createdAt },
                OR: [
                  { registeredAt: { lt: cursor.createdAt } },
                  { registeredAt: cursor.createdAt, id: { lt: cursor.id } },
                ],
              }),
        },
        orderBy: [{ registeredAt: 'desc' }, { id: 'desc' }],
        take: page.limit + 1,
      });
      const found = toPage(
        rows.map((row) => ({
          createdAt: row.registeredAt,
          id: row.id,
          animal: toReservedAnimal(row),
        })),
        page.limit,
      );
      return {
        items: found.items.map((item) => item.animal),
        nextCursor: found.nextCursor,
      };
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
