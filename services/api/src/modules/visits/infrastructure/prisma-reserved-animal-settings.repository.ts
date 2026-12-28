import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { ReservedAnimalSettings } from '../domain/ports/reserved-animal-settings.port';

/**
 * `ReservedAnimalSettings` on the `visit_settings` row (made by migration
 * `20261228000100_visits`). ASSUMPTION: read here until VIS-API-1 exposes its settings
 * (`VISIT_SCHEDULE.settings()` has no binding yet); then bind this port to that.
 */
@Injectable()
export class PrismaReservedAnimalSettings implements ReservedAnimalSettings {
  constructor(private readonly db: DbContext) {}

  async depositPayHours(): Promise<number> {
    try {
      const row = await this.db.client.visitSettings.findUnique({
        where: { singleton: true },
        select: { depositPayHours: true },
      });
      if (row === null) {
        throw new Error(
          'The visit_settings row is missing (its migration makes it)',
        );
      }
      return row.depositPayHours;
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
