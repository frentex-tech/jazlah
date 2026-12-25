import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { ModerationStep } from '../domain/moderation-step.type';
import type { NewModerationStep } from '../domain/new-moderation-step.type';
import type { ModerationActionLog } from '../domain/ports/moderation-action-log.port';
import { ModerationMapper } from './moderation.mapper';
import { ProfilesAndStaffModerationNames } from './profiles-and-staff-moderation-names';

/**
 * `ModerationActionLog` on `feed_moderation_actions`: insert and read only. A second
 * warning on a report violates `feed_moderation_actions_warn_key`, which the use case's
 * lock and status check make unreachable, so it is left to mapPrismaError (CONFLICT).
 */
@Injectable()
export class PrismaModerationActionLog implements ModerationActionLog {
  constructor(
    private readonly db: DbContext,
    private readonly names: ProfilesAndStaffModerationNames,
  ) {}

  async append(step: NewModerationStep): Promise<ModerationStep> {
    const row = await this.query(() =>
      this.db.client.feedModerationActionLog.create({
        data: {
          action: step.kind,
          reportId: step.reportId,
          subjectType: step.subjectType,
          subjectId: step.subjectId,
          causedById: step.causedById,
          actorId: step.actorId,
          note: step.note,
          createdAt: step.at,
        },
      }),
    );
    const names = await this.names.staffNames(
      row.actorId === null ? [] : [row.actorId],
    );
    return ModerationMapper.toStep(row, names);
  }

  async listForReport(reportId: string): Promise<readonly ModerationStep[]> {
    const rows = await this.query(() =>
      this.db.client.feedModerationActionLog.findMany({
        where: { reportId },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
    );
    const names = await this.names.staffNames([
      ...new Set(
        rows.flatMap((row) => (row.actorId === null ? [] : [row.actorId])),
      ),
    ]);
    return rows.map((row) => ModerationMapper.toStep(row, names));
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
