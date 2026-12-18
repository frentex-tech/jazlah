import { Inject, Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { LOYALTY_AUDIT_ACTIONS } from '../domain/loyalty-audit-actions.constants';
import type { LoyaltySettings } from '../domain/loyalty-settings.type';
import type { LoyaltySettingsChanges } from './loyalty-settings-changes.type';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';

/**
 * An admin replaces the loyalty rules; audited with the old and new values. Applies from
 * now on. A rule left out (`charityContributionPoints`, which older dashboards do not
 * send) keeps its stored value, as do the tier thresholds (their own route).
 */
@Injectable()
export class UpdateLoyaltySettingsUseCase {
  constructor(
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  execute(
    actorId: string,
    changes: LoyaltySettingsChanges,
  ): Promise<LoyaltySettings> {
    return this.transactions.run(async () => {
      const before = await this.settings.get();
      const next: LoyaltySettings = {
        ...changes,
        charityContributionPoints:
          changes.charityContributionPoints ?? before.charityContributionPoints,
        goldTierPoints: before.goldTierPoints,
        platinumTierPoints: before.platinumTierPoints,
      };
      const id = await this.settings.save(next);
      await this.audit.write({
        actorId,
        action: LOYALTY_AUDIT_ACTIONS.settingsUpdated,
        entity: 'loyalty_settings',
        entityId: id,
        metadata: {
          ...prefixed('before', before),
          ...prefixed('after', next),
        },
      });
      return next;
    });
  }
}

/** `{ pointsPerRiyal: 1 }` as `{ "before.pointsPerRiyal": 1 }`: audit metadata is flat. */
function prefixed(
  prefix: string,
  settings: LoyaltySettings,
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(settings).map(([key, value]) => [`${prefix}.${key}`, value]),
  );
}
