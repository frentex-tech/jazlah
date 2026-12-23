import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { OccasionType } from '../domain/occasion-type.type';
import type { OccasionTypeRepository } from '../domain/ports/occasion-type.repository.port';
import { OccasionMapper } from './occasion.mapper';

/** `OccasionTypeRepository` on `occasion_types`. */
@Injectable()
export class PrismaOccasionTypeRepository implements OccasionTypeRepository {
  constructor(private readonly db: DbContext) {}

  async list(): Promise<readonly OccasionType[]> {
    const rows = await this.query(() =>
      this.db.client.occasionType.findMany({
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      }),
    );
    return rows.map((row) => OccasionMapper.toType(row));
  }

  async find(id: string): Promise<OccasionType | null> {
    const row = await this.query(() =>
      this.db.client.occasionType.findUnique({ where: { id } }),
    );
    return row === null ? null : OccasionMapper.toType(row);
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
