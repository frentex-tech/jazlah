import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { LOYALTY_AUDIT_ACTIONS } from '../domain/loyalty-audit-actions.constants';
import type { LoyaltyTierThresholds } from '../domain/loyalty-tier-thresholds.type';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';

/**
 * An admin sets the tier thresholds (the other rules keep their values); audited with the
 * old and new ones, applied from the next read. VALIDATION_FAILED on `platinumTierPoints`
 * (`aboveGold`) unless platinum is above gold.
 */
@Injectable()
export class UpdateLoyaltyTiersUseCase {
  constructor(
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(
    actorId: string,
    tiers: LoyaltyTierThresholds,
  ): Promise<LoyaltyTierThresholds> {
    if (tiers.platinumTierPoints <= tiers.goldTierPoints) {
      const details: FieldError[] = [
        { field: 'platinumTierPoints', constraints: ['aboveGold'] },
      ];
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    }
    return this.transactions.run(async () => {
      const before = await this.settings.get();
      const id = await this.settings.save({ ...before, ...tiers });
      await this.audit.write({
        actorId,
        action: LOYALTY_AUDIT_ACTIONS.tiersUpdated,
        entity: 'loyalty_settings',
        entityId: id,
        metadata: {
          'before.goldTierPoints': before.goldTierPoints,
          'before.platinumTierPoints': before.platinumTierPoints,
          'after.goldTierPoints': tiers.goldTierPoints,
          'after.platinumTierPoints': tiers.platinumTierPoints,
        },
      });
      return {
        goldTierPoints: tiers.goldTierPoints,
        platinumTierPoints: tiers.platinumTierPoints,
      };
    });
  }
}
