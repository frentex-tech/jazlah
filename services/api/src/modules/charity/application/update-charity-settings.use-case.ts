import { Inject, Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { CHARITY_AUDIT_ACTIONS } from '../domain/charity-audit-actions.constants';
import type { CharitySettings } from '../domain/charity-settings.type';
import {
  CHARITY_SETTINGS,
  type CharitySettingsRepository,
} from '../domain/ports/charity-settings.repository.port';

/** An admin replaces the Sahm Al-Khair rules; audited with the old and new values. Applies to the next sacrifice. */
@Injectable()
export class UpdateCharitySettingsUseCase {
  constructor(
    @Inject(CHARITY_SETTINGS)
    private readonly settings: CharitySettingsRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  execute(actorId: string, next: CharitySettings): Promise<CharitySettings> {
    return this.transactions.run(async () => {
      const before = await this.settings.get();
      const id = await this.settings.save(next);
      await this.audit.write({
        actorId,
        action: CHARITY_AUDIT_ACTIONS.settingsUpdated,
        entity: 'charity_settings',
        entityId: id,
        metadata: { ...prefixed('before', before), ...prefixed('after', next) },
      });
      return next;
    });
  }
}

/** `{ autoOpenNext: true }` as `{ "before.autoOpenNext": true }`: audit metadata is flat. */
function prefixed(
  prefix: string,
  settings: CharitySettings,
): Record<string, string | number | boolean> {
  return Object.fromEntries(
    Object.entries(settings).map(([key, value]) => [`${prefix}.${key}`, value]),
  );
}
