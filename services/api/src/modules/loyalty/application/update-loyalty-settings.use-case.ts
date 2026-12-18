import { Inject, Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { LOYALTY_AUDIT_ACTIONS } from '../domain/loyalty-audit-actions.constants';
import type { LoyaltySettings } from '../domain/loyalty-settings.type';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';

/** An admin replaces the loyalty rules; audited with the old and new values. Applies from now on. */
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

  execute(actorId: string, next: LoyaltySettings): Promise<LoyaltySettings> {
    return this.transactions.run(async () => {
      const before = await this.settings.get();
      const saved = await this.settings.save(next);
      await this.audit.write({
        actorId,
        action: LOYALTY_AUDIT_ACTIONS.settingsUpdated,
        entity: 'loyalty_settings',
        entityId: 'singleton',
        metadata: {
          ...prefixed('before', before),
          ...prefixed('after', saved),
        },
      });
      return saved;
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
