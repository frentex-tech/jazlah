import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { AnimalDepositDeadlines } from '../domain/ports/animal-deposit-deadlines.port';

/** `AnimalDepositDeadlines` on `reserved_animals` (index `reserved_animals_status_deposit_due_at_idx`). */
@Injectable()
export class PrismaAnimalDepositDeadlines implements AnimalDepositDeadlines {
  constructor(private readonly db: DbContext) {}

  async dueForExpiry(now: Date, limit: number): Promise<readonly string[]> {
    const rows = await this.db.client.reservedAnimal
      .findMany({
        where: { status: 'reserved', depositDueAt: { lte: now } },
        orderBy: [{ depositDueAt: 'asc' }, { id: 'asc' }],
        take: limit,
        select: { id: true },
      })
      .catch(mapPrismaError);
    return rows.map((row) => row.id);
  }

  async dueSoon(
    from: Date,
    until: Date,
    limit: number,
  ): Promise<readonly string[]> {
    const rows = await this.db.client.reservedAnimal
      .findMany({
        where: {
          status: 'reserved',
          dueSoonNotifiedAt: null,
          depositDueAt: { gt: from, lte: until },
        },
        orderBy: [{ depositDueAt: 'asc' }, { id: 'asc' }],
        take: limit,
        select: { id: true },
      })
      .catch(mapPrismaError);
    return rows.map((row) => row.id);
  }

  async claimDueSoon(animalId: string, now: Date): Promise<boolean> {
    const updated = await this.db.client.reservedAnimal
      .updateMany({
        where: { id: animalId, status: 'reserved', dueSoonNotifiedAt: null },
        data: { dueSoonNotifiedAt: now },
      })
      .catch(mapPrismaError);
    return updated.count === 1;
  }
}
