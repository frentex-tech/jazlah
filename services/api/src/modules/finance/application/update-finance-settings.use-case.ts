import { Inject, Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FINANCE_AUDIT_ACTIONS } from '../domain/finance-audit-actions.constants';
import type { FinanceSettings } from '../domain/finance-settings.type';
import {
  FINANCE_SETTINGS,
  type FinanceSettingsRepository,
} from '../domain/ports/finance-settings.repository.port';

/**
 * An admin replaces the finance settings; audited with the old and new values. The
 * default commission applies to stores approved from now on (each store keeps its own
 * rate, each order the rate it was placed with); the payout day to the next payout.
 */
@Injectable()
export class UpdateFinanceSettingsUseCase {
  constructor(
    @Inject(FINANCE_SETTINGS)
    private readonly settings: FinanceSettingsRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  execute(actorId: string, next: FinanceSettings): Promise<FinanceSettings> {
    return this.transactions.run(async () => {
      const before = await this.settings.get();
      const id = await this.settings.save(next);
      await this.audit.write({
        actorId,
        action: FINANCE_AUDIT_ACTIONS.settingsUpdated,
        entity: 'finance_settings',
        entityId: id,
        metadata: {
          'before.defaultCommissionBasisPoints':
            before.defaultCommissionBasisPoints,
          'before.payoutDay': before.payoutDay,
          'after.defaultCommissionBasisPoints':
            next.defaultCommissionBasisPoints,
          'after.payoutDay': next.payoutDay,
        },
      });
      return next;
    });
  }
}
