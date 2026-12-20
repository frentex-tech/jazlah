import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { FeatureFlag } from './feature-flag.type';
import { FEATURE_FLAGS } from './feature-flags.constants';
import type { FeatureFlags } from './feature-flags.type';
import { SETTINGS_AUDIT } from './settings-audit-actions.constants';

/**
 * The feature flags, kept in `operations_settings.features` (one JSON object on the
 * settings row). A flag missing from the object, or not `true`, is off. Read on every
 * flagged request (one primary-key read, no cache), so a change counts at once.
 */
@Injectable()
export class FeatureFlagsService {
  constructor(
    private readonly db: DbContext,
    // Narrowed to what is used, so a unit test passes a plain object.
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly audit: AuditLogWriter,
  ) {}

  /** Every flag with whether it is on. */
  async all(): Promise<FeatureFlags> {
    return this.toFlags((await this.readRow()).features);
  }

  async isEnabled(flag: FeatureFlag): Promise<boolean> {
    return (await this.all())[flag];
  }

  /** FEATURE_DISABLED (`details.feature`) unless the flag is on. */
  async assertEnabled(flag: FeatureFlag): Promise<void> {
    if (!(await this.isEnabled(flag))) {
      throw new AppError(ErrorCode.FEATURE_DISABLED, {
        details: { feature: flag },
      });
    }
  }

  /** Sets the flags present in `changes`; the rest stay. Audited with the flags that changed, before and after. */
  async update(
    changes: Partial<FeatureFlags>,
    actorId: string,
    ip?: string,
  ): Promise<FeatureFlags> {
    return this.transactions.run(async () => {
      await this.query(
        () => this.db.client.$queryRaw`
          SELECT "id" FROM "operations_settings" WHERE "singleton" FOR UPDATE`,
      );
      const row = await this.readRow();
      const before = this.toFlags(row.features);
      const after: FeatureFlags = { ...before };
      const was: Record<string, string> = {};
      const now: Record<string, string> = {};
      for (const flag of FEATURE_FLAGS) {
        const value = changes[flag];
        if (value !== undefined && value !== before[flag]) {
          (after as Record<FeatureFlag, boolean>)[flag] = value;
          was[flag] = String(before[flag]);
          now[flag] = String(value);
        }
      }
      if (Object.keys(now).length === 0) {
        return after;
      }
      await this.query(() =>
        this.db.client.operationsSettings.update({
          where: { singleton: true },
          data: { features: { ...after } },
        }),
      );
      await this.audit.write({
        actorId,
        ...SETTINGS_AUDIT.featuresUpdated,
        entityId: row.id,
        before: was,
        after: now,
        ip,
      });
      return after;
    });
  }

  private toFlags(stored: unknown): FeatureFlags {
    const saved =
      typeof stored === 'object' && stored !== null
        ? (stored as Record<string, unknown>)
        : {};
    return Object.fromEntries(
      FEATURE_FLAGS.map((flag) => [flag, saved[flag] === true]),
    ) as FeatureFlags;
  }

  // findFirst, not findUnique: see OperationsSettingsService.readRow (#338).
  private async readRow(): Promise<{ id: string; features: unknown }> {
    const row = await this.query(() =>
      this.db.client.operationsSettings.findFirst({
        where: { singleton: true },
        select: { id: true, features: true },
      }),
    );
    if (row === null) {
      throw new AppError(ErrorCode.INTERNAL_ERROR, {
        cause: new Error('operations_settings has no row'),
      });
    }
    return row;
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
